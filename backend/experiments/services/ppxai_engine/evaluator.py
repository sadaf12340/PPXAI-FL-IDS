import numpy as np
import torch
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
)
from sklearn.preprocessing import label_binarize


def _safe_float(x):
    """Convert numpy floats / NaN to JSON-safe Python values."""
    try:
        x = float(x)
        if np.isnan(x) or np.isinf(x):
            return None
        return x
    except Exception:
        return None


def evaluate_model(model, X, y):
    model.eval()

    with torch.no_grad():
        logits = model(torch.tensor(X, dtype=torch.float32))
        probs = torch.softmax(logits, dim=1).cpu().numpy()
        pred = probs.argmax(axis=1)

    y = np.array(y)

    out = {
        "accuracy": _safe_float(accuracy_score(y, pred)),
        "precision": _safe_float(precision_score(y, pred, average="weighted", zero_division=0)),
        "recall": _safe_float(recall_score(y, pred, average="weighted", zero_division=0)),
        "f1": _safe_float(f1_score(y, pred, average="weighted", zero_division=0)),
        "roc_auc": None,
        "pr_auc": None,
        "brier": None,
    }

    try:
        n_classes = probs.shape[1]

        if n_classes == 2:
            # binary
            roc_val = roc_auc_score(y, probs[:, 1])
            pr_val = average_precision_score(y, probs[:, 1])
            brier_val = np.mean((y - probs[:, 1]) ** 2)

            out["roc_auc"] = _safe_float(roc_val)
            out["pr_auc"] = _safe_float(pr_val)
            out["brier"] = _safe_float(brier_val)

        else:
            # multiclass
            y_bin = label_binarize(y, classes=np.arange(n_classes))

            # keep only classes that actually appear in y_true
            valid_cols = []
            for i in range(y_bin.shape[1]):
                col = y_bin[:, i]
                if np.any(col == 1) and np.any(col == 0):
                    valid_cols.append(i)

            if len(valid_cols) > 0:
                y_bin_valid = y_bin[:, valid_cols]
                probs_valid = probs[:, valid_cols]

                roc_val = roc_auc_score(
                    y_bin_valid,
                    probs_valid,
                    average="macro"
                )

                pr_val = average_precision_score(
                    y_bin_valid,
                    probs_valid,
                    average="macro"
                )

                brier_val = np.mean(np.sum((y_bin_valid - probs_valid) ** 2, axis=1))

                out["roc_auc"] = _safe_float(roc_val)
                out["pr_auc"] = _safe_float(pr_val)
                out["brier"] = _safe_float(brier_val)

    except Exception as e:
        print("⚠️ ROC/PR/Brier computation failed:", str(e))

    return out