import os
import numpy as np
import pandas as pd
import time
import math
import torch
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from experiments.services.model_loader import load_experiment_model
from .models import Experiment
from .services.ppxai_engine.trainer import FederatedTrainer
from .services.ppxai_engine.evaluator import evaluate_model
from .services.ppxai_engine.dp_accounting import run_dp_accounting_summary
from experiments.services.xai_service import (
    gradient_feature_importance,
    shap_feature_importance,
    dp_lime_feature_importance,
    dp_kernel_shap_feature_importance,
    cohort_explainability,
    dp_treeshap_feature_importance,
)
from experiments.services.calibration_service import compute_calibration_metrics
from experiments.services.privacy_attack_service import run_membership_inference_attack
from experiments.services.isotonic_service import run_isotonic_calibration
from experiments.services.insight_generator import (
    generate_training_insight,
    generate_xai_insight,
    generate_calibration_insight,
    generate_isotonic_insight,
    generate_privacy_insight,
)


def load_dataset(sample_train=200000, sample_test=50000):
    """
    Loads CICIoT23 from: backend/datasets/CICIOT23/{train.csv,test.csv}
    Returns scaled X_train/X_test and encoded y_train/y_test (int labels).
    """
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # -> backend/
    dataset_dir = os.path.join(base_dir, "datasets", "CICIOT23")

    train_path = os.path.join(dataset_dir, "train.csv")
    test_path = os.path.join(dataset_dir, "test.csv")

    full_train_df = pd.read_csv(train_path)
    full_test_df = pd.read_csv(test_path)

    # fit label encoder on full label universe BEFORE sampling
    full_train_labels = full_train_df["label"].astype(str).values
    full_test_labels = full_test_df["label"].astype(str).values

    le = LabelEncoder()
    le.fit(np.concatenate([full_train_labels, full_test_labels]))

    train_df = full_train_df.copy()
    test_df = full_test_df.copy()

    if sample_train and len(train_df) > sample_train:
        train_df = train_df.sample(n=sample_train, random_state=42)

    counts = train_df["label"].astype(str).value_counts()
    rare = counts[counts < 2].index

    if len(rare) > 0:
        train_df = train_df[~train_df["label"].astype(str).isin(rare)]

    if sample_test and len(test_df) > sample_test:
        test_df = test_df.sample(n=sample_test, random_state=42)

    y_train_raw = train_df["label"].astype(str).values
    y_test_raw = test_df["label"].astype(str).values

    feature_names = [c for c in train_df.columns if c != "label"]

    X_train = train_df[feature_names].values
    X_test = test_df[feature_names].values
    
    
    y_train = le.transform(y_train_raw)
    y_test = le.transform(y_test_raw)

    # scale (important for NN stability)
    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test = scaler.transform(X_test)

    return X_train, y_train, X_test, y_test, feature_names


def split_clients_shuffled(X, y, num_clients):
    """
    Shuffle then split evenly (robust; avoids stratified errors on rare classes).
    """
    idx = np.random.permutation(len(X))
    X, y = X[idx], y[idx]

    chunks = np.array_split(np.arange(len(X)), num_clients)
    clients = [(X[c], y[c]) for c in chunks]
    return clients


def make_json_safe(obj):
    if isinstance(obj, dict):
        return {k: make_json_safe(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [make_json_safe(v) for v in obj]
    elif isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return obj
    else:
        return obj


# ✅ ADD THIS HERE (GET endpoint)
@api_view(["GET"])
def get_experiment(request, experiment_id):
    try:
        exp = Experiment.objects.get(id=experiment_id)
        return Response({
            "experiment_id": str(exp.id),
            "mode": exp.mode,
            "rounds": exp.rounds,
            "clients": exp.clients,
            "local_epochs": exp.local_epochs,
            "sample_fraction": exp.sample_fraction,
            "history": exp.history,
            "test_metrics": exp.test_metrics,
            "xai_results": exp.xai_results,
            "calibration_results": exp.calibration_results,
            "privacy_attack_results": exp.privacy_attack_results,
            "dp_accounting": exp.dp_accounting,
            "status": exp.status,
            "runtime": getattr(exp, "runtime", None),
            "error": getattr(exp, "error", None),
            
        })
    except Experiment.DoesNotExist:
        return Response({"error": "Experiment not found"}, status=404)

@api_view(["POST"])
def run_ppxai_experiment(request):
    # ---- params from frontend ----
    mode = request.data.get("mode", "baseline")  # baseline/dp/ppxai

    # ✅ NEW: preset flag
    preset = request.data.get("preset", "full")  # demo/full

    # default (full)
    rounds = int(request.data.get("rounds", 8))
    num_clients = int(request.data.get("clients", 3))
    local_epochs = int(request.data.get("local_epochs", 1))
    sample_fraction = float(request.data.get("sample_fraction", 0.3))
    sample_train = int(request.data.get("sample_train", 200000))
    sample_test = int(request.data.get("sample_test", 50000))

    # DP knobs (KEEP EXACTLY LIKE THIS)
    epsilon_target = request.data.get("epsilon", None)
    epsilon_target = float(epsilon_target) if epsilon_target is not None else None

    delta = request.data.get("delta", None)
    delta = float(delta) if delta is not None else 1e-5

    max_grad_norm = request.data.get("max_grad_norm", None)
    max_grad_norm = float(max_grad_norm) if max_grad_norm is not None else 1.0

    # ✅ APPLY PRESET OVERRIDES (ONLY speed settings)
    if preset == "demo":
        rounds = min(rounds, 4)
        sample_train = min(sample_train, 80000)
        sample_test = min(sample_test, 15000)
        sample_fraction = min(sample_fraction, 0.25)

        # keep demo runs short for DP/PPXAI on CPU
        if mode in ["dp", "ppxai"]:
            local_epochs = 1
            sample_fraction = min(sample_fraction, 0.25)

    # ---- create experiment row first (so you always get an id) ----
    exp = Experiment.objects.create(
        mode=mode,
        rounds=rounds,
        clients=num_clients,
        local_epochs=local_epochs,
        sample_fraction=sample_fraction,
        epsilon_target=epsilon_target,
        delta=delta,
        max_grad_norm=max_grad_norm,
        status="running",
        history={},
        test_metrics={}
    )

    try:
        # ---- load dataset ----
        X_train, y_train, X_test, y_test, feature_names = load_dataset(
            sample_train=sample_train,
            sample_test=sample_test
        )

        input_dim = X_train.shape[1]
        num_classes = int(max(y_train.max(), y_test.max()) + 1)

        # ---- split to validation (from train) ----
        # If stratify fails due to rare class, fallback to non-stratified
        try:
            X_tr, X_val, y_tr, y_val = train_test_split(
                X_train, y_train, test_size=0.2, random_state=42, stratify=y_train
            )
        except Exception as e:
            print("WARNING: stratified split failed:", e)
            X_tr, X_val, y_tr, y_val = train_test_split(
                X_train, y_train, test_size=0.2, random_state=42
            )

        # ---- clients ----
        clients = split_clients_shuffled(X_tr, y_tr, num_clients)

        # ---- train ----
        start_time = time.time()
        trainer = FederatedTrainer(
            input_dim=input_dim,
            num_classes=num_classes,
            mode=mode,
            epsilon_target=epsilon_target,
            delta=delta,
            max_grad_norm=max_grad_norm,
        )
        
        model, history = trainer.train(
            clients=clients,
            X_val=X_val,
            y_val=y_val,
            rounds=rounds,
            local_epochs=local_epochs,
            sample_fraction=sample_fraction
        )

        # ---- test metrics ----
        test_metrics = evaluate_model(model, X_test, y_test)
        runtime = time.time() - start_time

       # ---- save trained model checkpoint ----
        models_dir = os.path.join(settings.BASE_DIR, "saved_models")
        os.makedirs(models_dir, exist_ok=True)

        model_path = os.path.join(models_dir, f"{exp.id}.pt")
        torch.save(model.state_dict(), model_path)

        history = make_json_safe(history)
        test_metrics = make_json_safe(test_metrics)

# ---- DP accounting ----
        try:
            if mode in ["dp", "ppxai"]:
                epsilon_train = epsilon_target if epsilon_target is not None else 5.0
                epsilon_explain = epsilon_target if epsilon_target is not None else 2.0
            else:
                epsilon_train = 0.0
                epsilon_explain = 0.0

            dp_accounting_results = run_dp_accounting_summary(
                epsilon_train=epsilon_train,
                epsilon_explain=epsilon_explain,
                delta=delta if delta is not None else 1e-5,
    )
        except Exception as e:
            dp_accounting_results = {
        "status": "error",
        "message": str(e),
    }

# ---- save ----
        exp.history = history
        exp.test_metrics = test_metrics
        exp.status = "completed"
        exp.runtime = runtime
        exp.model_path = model_path
        exp.dp_accounting = dp_accounting_results
        exp.save()
        training_insight = generate_training_insight(mode, test_metrics, history)
        return Response({
    "experiment_id": str(exp.id),
    "mode": mode,
    "rounds": rounds,
    "clients": num_clients,
    "local_epochs": local_epochs,
    "sample_fraction": sample_fraction,
    "history": history,
    "test_metrics": test_metrics,
    "runtime": runtime,
    "model_path": model_path,
    "dp_accounting": dp_accounting_results,
    "interpretation": training_insight,
})

    except Exception as e:
        exp.status = "failed"
        exp.error = str(e)
        exp.save()
        return Response({"experiment_id": str(exp.id), "status": "failed", "error": str(e)}, status=500)


@api_view(["POST"])
def run_explainability(request):
    try:
        experiment_id = request.data.get("experiment_id")
        method = request.data.get("method", "gradient")

        if not experiment_id:
            return Response({"error": "experiment_id is required"}, status=400)

        # load dataset using your existing loader
        X_train, y_train, X_test, y_test, feature_names = load_dataset(
    sample_train=2000,
    sample_test=500
)

        

        model, exp = load_experiment_model(experiment_id)

        # safe small subset
        X_sample = X_test[:64]

        if method == "gradient":
            top_features = gradient_feature_importance(
            model,
            X_sample,
            feature_names,
            top_k=10
            )

        elif method == "shap":
            X_background = X_test[:20]
            X_eval = X_test[20:30]

            eps_for_xai = exp.epsilon_target if exp.epsilon_target else 2.0

            top_features = shap_feature_importance(
            model,
            X_background,
            X_eval,
            feature_names,
            top_k=10,
            epsilon=eps_for_xai
        )
            
        elif method == "lime":
            X_train_ref = X_train[:200]
            X_instance = X_test[0]

            eps_for_xai = exp.epsilon_target if exp.epsilon_target else 2.0

            top_features = dp_lime_feature_importance(
            model,
            X_train_ref,
            X_instance,
            feature_names,
            class_names=None,
            top_k=10,
            epsilon=eps_for_xai
        )
        
        elif method == "kernelshap":
            X_sample = X_test[:200]

            eps_for_xai = exp.epsilon_target if exp.epsilon_target else 2.0

            top_features = dp_kernel_shap_feature_importance(
                model,
                X_sample,
                feature_names,
                top_k=10,
                epsilon=eps_for_xai
            )

        elif method == "cohort":
            X_sample = X_test[:200]
            cohorts = cohort_explainability(X_sample, n_clusters=5)
            interpretation = generate_xai_insight(method, cohorts=cohorts)
            return Response({
                "experiment_id": str(exp.id),
                "mode": exp.mode,
                "method": method,
                "sample_count": int(len(X_sample)),
                "cohorts": cohorts,
                "interpretation": interpretation,
            })
        
        elif method == "dp-treeshap":
            X_sample = X_test[:300]

            eps_for_xai = exp.epsilon_target if exp.epsilon_target else 2.0

            top_features = dp_treeshap_feature_importance(
                model,
                X_sample,
                feature_names,
                top_k=10,
                epsilon=eps_for_xai
            )

        else:
            return Response({"error": f"Unsupported method: {method}"}, status=400)
        exp.xai_results = {
            "last_method": method,
            "sample_count": int(len(X_sample)),
            "top_features": top_features[:10] if isinstance(top_features, list) else [],
            "status": "completed",
        }
        exp.save()
        interpretation = generate_xai_insight(method, top_features=top_features)
        return Response({
            "experiment_id": str(exp.id),
            "mode": exp.mode,
            "method": method,
            "top_features": top_features,
            "sample_count": int(len(X_sample)),
            "interpretation": interpretation,
        })

    except Exception as e:
        return Response({"error": str(e)}, status=500)
    
@api_view(["POST"])
def run_calibration(request):
    try:
        experiment_id = request.data.get("experiment_id")
        if not experiment_id:
            return Response({"error": "experiment_id is required"}, status=400)

        # load safe subset of dataset
        X_train, y_train, X_test, y_test, feature_names = load_dataset(
            sample_train=2000,
            sample_test=1000
        )

        model, exp = load_experiment_model(experiment_id)
                # align dataset labels with model output dimension
        with torch.no_grad():
            dummy_out = model(torch.tensor(X_test[:1], dtype=torch.float32))
            model_num_classes = int(dummy_out.shape[1])

        valid_mask = y_test < model_num_classes
        X_test = X_test[valid_mask]
        y_test = y_test[valid_mask]
        metrics = compute_calibration_metrics(model, X_test, y_test, n_bins=10)

        class_names = {}
        for item in metrics["classwise_reliability"]:
            cls_id = item["class_id"]
            class_names[str(cls_id)] = f"Class {cls_id}"

        state = "Needs Attention"
        if metrics["ece"] < 0.05:
            state = "Excellent Calibration"
        elif metrics["ece"] < 0.10:
            state = "Reasonably Calibrated"
        elif metrics["ece"] < 0.20:
            state = "Moderate Miscalibration"

        exp.calibration_results = {
            "ece": metrics["ece"],
            "brier": metrics["brier"],
            "avg_confidence": metrics["avg_confidence"],
            "avg_accuracy": metrics["avg_accuracy"],
            "state": state,
            "sample_count": int(len(X_test)),
            "status": "completed",
        }
        exp.save()
        interpretation = generate_calibration_insight(
            metrics["ece"],
            metrics["brier"],
            metrics["avg_confidence"],
            metrics["avg_accuracy"],
        )
        return Response({
            "experiment_id": str(exp.id),
            "mode": exp.mode,
            "ece": metrics["ece"],
            "brier": metrics["brier"],
            "avg_confidence": metrics["avg_confidence"],
            "avg_accuracy": metrics["avg_accuracy"],
            "bin_stats": metrics["bin_stats"],
            "classwise_reliability": metrics["classwise_reliability"],
            "class_names": class_names,
            "sample_count": int(len(X_test)),
            "interpretation": interpretation,
        })

    except Exception as e:
        return Response({"error": str(e)}, status=500)


@api_view(["POST"])
def run_isotonic_calibration_view(request):
    try:
        experiment_id = request.data.get("experiment_id")
        if not experiment_id:
            return Response({"error": "experiment_id is required"}, status=400)

        X_train, y_train, X_test, y_test, feature_names = load_dataset(
            sample_train=2500,
            sample_test=1200
        )

        model, exp = load_experiment_model(experiment_id)

        with torch.no_grad():
            dummy_out = model(torch.tensor(X_test[:1], dtype=torch.float32))
            model_num_classes = int(dummy_out.shape[1])

        valid_train = y_train < model_num_classes
        valid_test = y_test < model_num_classes

        X_train = X_train[valid_train]
        y_train = y_train[valid_train]
        X_test = X_test[valid_test]
        y_test = y_test[valid_test]

        # calibration split from train, evaluation on test
        cal_n = min(800, len(X_train))
        eval_n = min(1000, len(X_test))

        X_cal = X_train[:cal_n]
        y_cal = y_train[:cal_n]
        X_eval = X_test[:eval_n]
        y_eval = y_test[:eval_n]

        result = run_isotonic_calibration(
            model=model,
            X_cal=X_cal,
            y_cal=y_cal,
            X_eval=X_eval,
            y_eval=y_eval,
            n_bins=10,
        )

        exp.calibration_results = {
            **(exp.calibration_results or {}),
            "isotonic": {
                "before_ece": result["before"]["ece"],
                "after_ece": result["after"]["ece"],
                "before_brier": result["before"]["brier"],
                "after_brier": result["after"]["brier"],
                "ece_gain": result["improvement"]["ece_gain"],
                "brier_gain": result["improvement"]["brier_gain"],
                "sample_count": int(len(X_eval)),
                "status": "completed",
            }
        }
        exp.save()
        interpretation = generate_isotonic_insight(
            result["before"],
            result["after"],
            result["improvement"],
        )
        return Response({
            "experiment_id": str(exp.id),
            "mode": exp.mode,
            "sample_count": int(len(X_eval)),
            "before": result["before"],
            "after": result["after"],
            "improvement": result["improvement"],
            "interpretation": interpretation,
        })

    except Exception as e:
        return Response({"error": str(e)}, status=500)


@api_view(["POST"])
def run_privacy_attack(request):
    try:
        experiment_id = request.data.get("experiment_id")
        if not experiment_id:
            return Response({"error": "experiment_id is required"}, status=400)

        X_train, y_train, X_test, y_test, feature_names = load_dataset(
            sample_train=2000,
            sample_test=1000
        )

        model, exp = load_experiment_model(experiment_id)

        # member = train subset, non-member = test subset
        n = min(300, len(X_train), len(X_test))
        X_member = X_train[:n]
        X_nonmember = X_test[:n]

        result = run_membership_inference_attack(model, X_member, X_nonmember)

        leakage_state = "Near-Random Attack"
        if result["attack_auc"] is not None:
            if result["attack_auc"] > 0.7:
                leakage_state = "High Leakage"
            elif result["attack_auc"] > 0.6:
                leakage_state = "Moderate Leakage"
            elif result["attack_auc"] > 0.52:
                leakage_state = "Weak Leakage"

        exp.privacy_attack_results = {
            "attack_accuracy": result["attack_accuracy"],
            "attack_auc": result["attack_auc"],
            "member_mean_confidence": result["member_mean_confidence"],
            "nonmember_mean_confidence": result["nonmember_mean_confidence"],
            "leakage_score": result["leakage_score"],
            "state": leakage_state,
            "sample_count": n,
            "status": "completed",
        }
        exp.save()
        interpretation = generate_privacy_insight(
            result["attack_auc"],
            result["attack_accuracy"],
            result["leakage_score"],
            result["member_mean_confidence"],
            result["nonmember_mean_confidence"],
        )
        return Response({
            "experiment_id": str(exp.id),
            "mode": exp.mode,
            "attack_accuracy": result["attack_accuracy"],
            "attack_auc": result["attack_auc"],
            "member_mean_confidence": result["member_mean_confidence"],
            "nonmember_mean_confidence": result["nonmember_mean_confidence"],
            "leakage_score": result["leakage_score"],
            "member_scores": result["member_scores"],
            "nonmember_scores": result["nonmember_scores"],
            "threshold": result["threshold"],
            "sample_count": n,
            "interpretation": interpretation,
        })

    except Exception as e:
        return Response({"error": str(e)}, status=500)