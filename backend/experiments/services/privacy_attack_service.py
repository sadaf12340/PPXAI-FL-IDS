import numpy as np
import torch
from sklearn.metrics import accuracy_score, roc_auc_score


def run_membership_inference_attack(model, X_member, X_nonmember):
    """
    Confidence-based MIA:
    - member samples: training-like samples
    - nonmember samples: unseen/test samples

    Attack score = max softmax confidence
    Higher confidence often suggests membership.
    """
    model.eval()

    def get_confidence_scores(X):
        with torch.no_grad():
            logits = model(torch.tensor(X, dtype=torch.float32))
            probs = torch.softmax(logits, dim=1).cpu().numpy()
            conf = probs.max(axis=1)
        return conf

    member_scores = get_confidence_scores(X_member)
    nonmember_scores = get_confidence_scores(X_nonmember)

    y_true = np.concatenate([
        np.ones(len(member_scores), dtype=int),
        np.zeros(len(nonmember_scores), dtype=int),
    ])

    scores = np.concatenate([member_scores, nonmember_scores])

    threshold = float(np.median(scores))
    y_pred = (scores >= threshold).astype(int)

    attack_acc = float(accuracy_score(y_true, y_pred))

    try:
        attack_auc = float(roc_auc_score(y_true, scores))
    except Exception:
        attack_auc = None

    leakage_score = float(abs(member_scores.mean() - nonmember_scores.mean()))

    return {
        "attack_accuracy": attack_acc,
        "attack_auc": attack_auc,
        "member_mean_confidence": float(member_scores.mean()),
        "nonmember_mean_confidence": float(nonmember_scores.mean()),
        "leakage_score": leakage_score,
        "member_scores": member_scores.tolist(),
        "nonmember_scores": nonmember_scores.tolist(),
        "threshold": threshold,
    }