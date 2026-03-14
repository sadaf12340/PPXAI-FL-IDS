import numpy as np
import torch
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import brier_score_loss


def _predict_probs(model, X, batch_size=512):
    probs = []
    model.eval()

    with torch.no_grad():
        for i in range(0, len(X), batch_size):
            xb = torch.tensor(X[i:i + batch_size], dtype=torch.float32)
            logits = model(xb)
            p = torch.softmax(logits, dim=1).cpu().numpy()
            probs.append(p)

    return np.vstack(probs)


def _compute_ece(y_true, probs, n_bins=10):
    confidences = np.max(probs, axis=1)
    predictions = np.argmax(probs, axis=1)
    correctness = (predictions == y_true).astype(float)

    bin_edges = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    bin_stats = []

    for i in range(n_bins):
        left = bin_edges[i]
        right = bin_edges[i + 1]

        if i == n_bins - 1:
            mask = (confidences >= left) & (confidences <= right)
        else:
            mask = (confidences >= left) & (confidences < right)

        count = int(mask.sum())

        if count == 0:
            bin_stats.append({
                "bin": i,
                "left": float(left),
                "right": float(right),
                "count": 0,
                "avg_confidence": None,
                "accuracy": None,
                "gap": None,
            })
            continue

        avg_conf = float(confidences[mask].mean())
        acc = float(correctness[mask].mean())
        gap = abs(avg_conf - acc)

        ece += (count / len(y_true)) * gap

        bin_stats.append({
            "bin": i,
            "left": float(left),
            "right": float(right),
            "count": count,
            "avg_confidence": avg_conf,
            "accuracy": acc,
            "gap": float(gap),
        })

    return float(ece), bin_stats


def _compute_multiclass_brier(y_true, probs):
    num_classes = probs.shape[1]
    y_onehot = np.zeros((len(y_true), num_classes), dtype=np.float32)
    y_onehot[np.arange(len(y_true)), y_true] = 1.0
    return float(np.mean(np.sum((probs - y_onehot) ** 2, axis=1)))


def run_isotonic_calibration(model, X_cal, y_cal, X_eval, y_eval, n_bins=10):
    """
    Fits one-vs-rest isotonic regressors on a calibration split,
    applies them to eval split, renormalizes probabilities, and
    returns before/after calibration metrics.
    """
    X_cal = np.asarray(X_cal, dtype=np.float32)
    X_eval = np.asarray(X_eval, dtype=np.float32)
    y_cal = np.asarray(y_cal)
    y_eval = np.asarray(y_eval)

    cal_probs = _predict_probs(model, X_cal)
    eval_probs_before = _predict_probs(model, X_eval)

    num_classes = eval_probs_before.shape[1]
    calibrated_eval = np.zeros_like(eval_probs_before, dtype=np.float32)

    for c in range(num_classes):
        iso = IsotonicRegression(out_of_bounds="clip")
        y_binary = (y_cal == c).astype(int)

        # If class absent or constant target, keep original probs
        if len(np.unique(y_binary)) < 2:
            calibrated_eval[:, c] = eval_probs_before[:, c]
            continue

        iso.fit(cal_probs[:, c], y_binary)
        calibrated_eval[:, c] = iso.transform(eval_probs_before[:, c])

    row_sums = calibrated_eval.sum(axis=1, keepdims=True)
    row_sums[row_sums == 0] = 1.0
    eval_probs_after = calibrated_eval / row_sums

    ece_before, bins_before = _compute_ece(y_eval, eval_probs_before, n_bins=n_bins)
    ece_after, bins_after = _compute_ece(y_eval, eval_probs_after, n_bins=n_bins)

    brier_before = _compute_multiclass_brier(y_eval, eval_probs_before)
    brier_after = _compute_multiclass_brier(y_eval, eval_probs_after)

    avg_conf_before = float(np.max(eval_probs_before, axis=1).mean())
    avg_conf_after = float(np.max(eval_probs_after, axis=1).mean())

    pred_before = np.argmax(eval_probs_before, axis=1)
    pred_after = np.argmax(eval_probs_after, axis=1)

    avg_acc_before = float((pred_before == y_eval).mean())
    avg_acc_after = float((pred_after == y_eval).mean())

    return {
        "before": {
            "ece": ece_before,
            "brier": brier_before,
            "avg_confidence": avg_conf_before,
            "avg_accuracy": avg_acc_before,
            "bin_stats": bins_before,
        },
        "after": {
            "ece": ece_after,
            "brier": brier_after,
            "avg_confidence": avg_conf_after,
            "avg_accuracy": avg_acc_after,
            "bin_stats": bins_after,
        },
        "improvement": {
            "ece_gain": float(ece_before - ece_after),
            "brier_gain": float(brier_before - brier_after),
        }
    }