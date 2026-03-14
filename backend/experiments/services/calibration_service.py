import numpy as np
import torch


def compute_calibration_metrics(model, X, y, n_bins=10, top_k_classes=3):
    """
    Compute multiclass calibration metrics:
    - ECE
    - Brier score
    - overall reliability bins
    - class-wise reliability bins for top frequent classes
    """
    model.eval()

    with torch.no_grad():
        logits = model(torch.tensor(X, dtype=torch.float32))
        probs = torch.softmax(logits, dim=1).cpu().numpy()
        preds = probs.argmax(axis=1)
        confidences = probs.max(axis=1)

    n_classes = probs.shape[1]

    valid_mask = y < n_classes
    probs = probs[valid_mask]
    preds = preds[valid_mask]
    confidences = confidences[valid_mask]
    y = y[valid_mask]

    correct = (preds == y).astype(np.float32)

    # ---------- overall ECE ----------
    bin_edges = np.linspace(0.0, 1.0, n_bins + 1)
    bin_stats = []
    ece = 0.0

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
        avg_acc = float(correct[mask].mean())
        gap = abs(avg_acc - avg_conf)

        ece += (count / len(y)) * gap

        bin_stats.append({
            "bin": i,
            "left": float(left),
            "right": float(right),
            "count": count,
            "avg_confidence": avg_conf,
            "accuracy": avg_acc,
            "gap": float(gap),
        })

    # ---------- multiclass brier ----------
    y_onehot = np.eye(n_classes)[y]
    brier = float(np.mean(np.sum((probs - y_onehot) ** 2, axis=1)))

    # ---------- class-wise reliability for top frequent classes ----------
    class_counts = np.bincount(y, minlength=n_classes)
    top_classes = np.argsort(class_counts)[::-1][:top_k_classes]

    classwise_reliability = []

    for cls in top_classes:
        y_true_cls = (y == cls).astype(np.float32)
        prob_cls = probs[:, cls]

        cls_bins = []

        for i in range(n_bins):
            left = bin_edges[i]
            right = bin_edges[i + 1]

            if i == n_bins - 1:
                mask = (prob_cls >= left) & (prob_cls <= right)
            else:
                mask = (prob_cls >= left) & (prob_cls < right)

            count = int(mask.sum())

            if count == 0:
                cls_bins.append({
                    "bin": i,
                    "left": float(left),
                    "right": float(right),
                    "count": 0,
                    "avg_confidence": None,
                    "fraction_positive": None,
                    "gap": None,
                })
                continue

            avg_conf = float(prob_cls[mask].mean())
            frac_pos = float(y_true_cls[mask].mean())
            gap = abs(frac_pos - avg_conf)

            cls_bins.append({
                "bin": i,
                "left": float(left),
                "right": float(right),
                "count": count,
                "avg_confidence": avg_conf,
                "fraction_positive": frac_pos,
                "gap": float(gap),
            })

        classwise_reliability.append({
            "class_id": int(cls),
            "count": int(class_counts[cls]),
            "bins": cls_bins,
        })

    return {
        "ece": float(ece),
        "brier": brier,
        "avg_confidence": float(confidences.mean()),
        "avg_accuracy": float(correct.mean()),
        "bin_stats": bin_stats,
        "classwise_reliability": classwise_reliability,
    }