def _safe(x, default=None):
    return default if x is None else x


def _fmt(x, digits=4):
    if x is None:
        return "N/A"
    try:
        return f"{float(x):.{digits}f}"
    except Exception:
        return "N/A"


def generate_training_insight(mode, metrics, history=None):
    acc = _safe(metrics.get("accuracy"), 0.0)
    f1 = _safe(metrics.get("f1"), 0.0)
    roc_auc = metrics.get("roc_auc")
    pr_auc = metrics.get("pr_auc")

    if acc >= 0.85:
        utility = "strong"
    elif acc >= 0.70:
        utility = "good"
    elif acc >= 0.60:
        utility = "moderate"
    else:
        utility = "limited"

    mode_text = {
        "baseline": "baseline IDS model",
        "dp": "differentially private IDS model",
        "ppxai": "privacy-preserving explainable IDS model",
    }.get(mode, "experiment model")

    lines = []

    lines.append(
        f"This {mode_text} achieved an accuracy of {_fmt(acc)} and an F1-score of {_fmt(f1)}, "
        f"which suggests {utility} overall detection performance."
    )

    if roc_auc is not None:
        lines.append(
            f"The ROC-AUC value of {_fmt(roc_auc)} indicates how well the model separates traffic classes across decision thresholds."
        )

    if pr_auc is not None:
        lines.append(
            f"The PR-AUC value of {_fmt(pr_auc)} reflects how effectively the system balances precision and recall, especially for difficult or imbalanced cases."
        )

    if history:
        eps = history.get("epsilon", [])
        he_time = history.get("he_time", [])
        round_time = history.get("round_time", [])

        last_eps = next((v for v in reversed(eps) if isinstance(v, (int, float))), None)
        last_he = next((v for v in reversed(he_time) if isinstance(v, (int, float))), None)
        last_rt = next((v for v in reversed(round_time) if isinstance(v, (int, float))), None)

        if mode == "dp" and last_eps is not None:
            lines.append(
                f"The final privacy budget is epsilon = {_fmt(last_eps)}, which summarizes the privacy cost spent during training."
            )

        if mode == "ppxai":
            if last_he is not None and last_he > 0.01:
                lines.append(
                    f"Secure aggregation appears to be active in this run, with homomorphic-encryption overhead reaching about {_fmt(last_he, 3)} seconds in the latest round."
                )
            else:
                lines.append(
                    "Secure aggregation fallback appears to have been used in this run, meaning encrypted aggregation was not strongly active in the final rounds."
                )

        if last_rt is not None:
            lines.append(
                f"The latest recorded round time is approximately {_fmt(last_rt, 3)} seconds, giving a practical sense of runtime cost."
            )

    lines.append(
        "In simple terms, this result tells us how well the system detects suspicious traffic and what trade-offs were involved during training."
    )

    return " ".join(lines)


def generate_xai_insight(method, top_features=None, cohorts=None):
    method_name = {
        "gradient": "gradient attribution",
        "shap": "DP-SHAP",
        "lime": "DP-LIME",
        "kernelshap": "DP-KernelSHAP",
        "dp-treeshap": "DP-TreeSHAP",
        "cohort": "cohort analysis",
    }.get(method, method)

    if method == "cohort":
        if not cohorts:
            return (
                "The cohort analysis was completed, but the system did not return enough grouping information to summarize the traffic clusters clearly."
            )

        try:
            top = sorted(cohorts, key=lambda x: x.get("count", 0), reverse=True)[:3]
            parts = [f"cluster {c.get('cluster')} with {c.get('count')} samples" for c in top]
            joined = ", ".join(parts)
        except Exception:
            joined = "multiple traffic clusters"

        return (
            f"The explainability module used {method_name} to group similar traffic behaviors. "
            f"The most visible groups include {joined}. "
            "This suggests the model is seeing recurring behavior patterns rather than treating all traffic as one uniform type. "
            "In simple terms, the system is organizing network activity into behavior families that may represent different traffic styles or threat patterns."
        )

    if not top_features:
        return (
            f"The explainability module ran using {method_name}, but there were not enough ranked feature results to generate a detailed interpretation."
        )

    names = [str(x[0]) for x in top_features[:5] if isinstance(x, (list, tuple)) and len(x) >= 2]
    vals = [x[1] for x in top_features[:3] if isinstance(x, (list, tuple)) and len(x) >= 2]

    feature_text = ", ".join(names[:3]) if names else "the top ranked input features"

    strength_comment = ""
    try:
        if vals:
            strongest = float(vals[0])
            if strongest >= 0.5:
                strength_comment = "The leading signal is very dominant, which means one feature is strongly steering the explanation."
            elif strongest >= 0.1:
                strength_comment = "The leading signals have meaningful influence, but the explanation still appears distributed across several features."
            else:
                strength_comment = "The feature influence appears spread out, which suggests the model is relying on multiple smaller signals rather than one dominant factor."
    except Exception:
        pass

    return (
        f"The explainability analysis used {method_name} and found that features such as {feature_text} are among the strongest signals influencing the model's decision. "
        f"{strength_comment} "
        "This means the system is not making predictions blindly; it is basing them on specific measurable traffic characteristics. "
        "In simple terms, these top features are the main reasons the model is leaning toward a normal or suspicious prediction."
    )


def generate_calibration_insight(ece, brier, avg_conf, avg_acc):
    ece = _safe(ece, 0.0)
    brier = _safe(brier, 0.0)
    avg_conf = _safe(avg_conf, 0.0)
    avg_acc = _safe(avg_acc, 0.0)

    if ece < 0.05:
        trust = "highly reliable"
    elif ece < 0.10:
        trust = "reasonably reliable"
    elif ece < 0.20:
        trust = "usable but somewhat inconsistent"
    else:
        trust = "not very reliable yet"

    if avg_conf > avg_acc + 0.02:
        conf_text = "The model appears overconfident, meaning it sounds more certain than its actual correctness justifies."
    elif avg_acc > avg_conf + 0.02:
        conf_text = "The model appears slightly underconfident, meaning it performs better than its confidence values suggest."
    else:
        conf_text = "The model confidence is fairly close to its real accuracy, which is a good sign."

    return (
        f"The calibration analysis reports an Expected Calibration Error of {_fmt(ece)} and a Brier score of {_fmt(brier)}. "
        f"This suggests the confidence estimates are {trust}. "
        f"The average confidence is {_fmt(avg_conf)} while the observed average accuracy is {_fmt(avg_acc)}. "
        f"{conf_text} "
        "In simple terms, this page tells us whether the model is being honest about how sure it really is."
    )


def generate_isotonic_insight(before, after, improvement):
    before_ece = _safe(before.get("ece"), 0.0)
    after_ece = _safe(after.get("ece"), 0.0)
    before_brier = _safe(before.get("brier"), 0.0)
    after_brier = _safe(after.get("brier"), 0.0)
    ece_gain = _safe(improvement.get("ece_gain"), 0.0)
    brier_gain = _safe(improvement.get("brier_gain"), 0.0)

    if ece_gain > 0 and brier_gain > 0:
        verdict = "successfully improved the probability quality of the model"
    elif ece_gain > 0:
        verdict = "improved calibration consistency, although the probability error improvement is limited"
    else:
        verdict = "did not clearly improve calibration on this run"

    return (
        f"After isotonic recalibration, the ECE changed from {_fmt(before_ece)} to {_fmt(after_ece)}, and the Brier score changed from {_fmt(before_brier)} to {_fmt(after_brier)}. "
        f"This means isotonic calibration {verdict}. "
        f"The calibration gain is {_fmt(ece_gain)} in ECE and {_fmt(brier_gain)} in Brier score. "
        "In simple terms, isotonic recalibration teaches the model to express its confidence more realistically after training, without rebuilding the full model."
    )


def generate_privacy_insight(attack_auc, attack_accuracy, leakage_score, member_conf, nonmember_conf):
    attack_auc = _safe(attack_auc, 0.0)
    attack_accuracy = _safe(attack_accuracy, 0.0)
    leakage_score = _safe(leakage_score, 0.0)
    member_conf = _safe(member_conf, 0.0)
    nonmember_conf = _safe(nonmember_conf, 0.0)

    if attack_auc <= 0.52:
        privacy = "strong privacy resistance"
    elif attack_auc <= 0.60:
        privacy = "weak but detectable privacy leakage"
    elif attack_auc <= 0.70:
        privacy = "moderate privacy leakage"
    else:
        privacy = "high privacy leakage risk"

    relation = ""
    if member_conf > nonmember_conf:
        relation = "Training samples receive slightly higher confidence than unseen samples, which is the signal the attacker is trying to exploit."
    elif member_conf < nonmember_conf:
        relation = "Unseen samples are receiving confidence values comparable to or above training samples, which weakens the attack signal."
    else:
        relation = "The confidence gap between training and unseen samples is very small."

    return (
        f"The membership inference attack reached an AUC of {_fmt(attack_auc)} and an attack accuracy of {_fmt(attack_accuracy)}. "
        f"This suggests {privacy}. "
        f"The leakage score is {_fmt(leakage_score)}, with member confidence at {_fmt(member_conf)} and non-member confidence at {_fmt(nonmember_conf)}. "
        f"{relation} "
        "In simple terms, this result tells us how easily an attacker may guess whether the model has seen a particular sample before."
    )