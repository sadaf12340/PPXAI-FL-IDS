import numpy as np
import torch
import shap
from sklearn.cluster import KMeans
from lime.lime_tabular import LimeTabularExplainer
from sklearn.linear_model import Ridge
from sklearn.tree import DecisionTreeClassifier
def gradient_feature_importance(model, X_sample, feature_names, top_k=10):
    """
    Simple and safe feature importance using input gradients.
    Returns average absolute gradient importance per feature.
    """
    model.eval()

    x = torch.tensor(X_sample, dtype=torch.float32, requires_grad=True)
    logits = model(x)

    pred_classes = torch.argmax(logits, dim=1)
    selected = logits.gather(1, pred_classes.unsqueeze(1)).sum()

    model.zero_grad()
    selected.backward()

    grads = x.grad.detach().cpu().numpy()
    importance = np.mean(np.abs(grads), axis=0)

    ranked_idx = np.argsort(importance)[::-1][:top_k]

    top_features = [
        [str(feature_names[int(i)]), float(importance[i])]
        for i in ranked_idx
    ]

    return top_features


def _predict_fn(model, x_numpy):
    with torch.no_grad():
        x_tensor = torch.tensor(x_numpy, dtype=torch.float32)
        logits = model(x_tensor)
        probs = torch.softmax(logits, dim=1).cpu().numpy()
    return probs


def flatten_shap_values(shap_values):
    """
    Converts SHAP output (list or array) to a clean 2D matrix.
    """
    if isinstance(shap_values, list):
        shap_values = np.stack(shap_values, axis=0)  # (classes, samples, features)
        shap_values = np.mean(np.abs(shap_values), axis=0)  # (samples, features)
    elif isinstance(shap_values, np.ndarray) and shap_values.ndim == 3:
        shap_values = np.mean(np.abs(shap_values), axis=2)
    else:
        shap_values = np.abs(shap_values)
    return shap_values


def shap_feature_importance(model, X_background, X_eval, feature_names, top_k=10, epsilon=2.0):
    """
    DP-SHAP style feature importance:
    - SHAP KernelExplainer
    - safe multiclass flatten
    - small Gaussian noise for privacy-awareness
    """
    model.eval()

    explainer = shap.KernelExplainer(
        lambda x: _predict_fn(model, x),
        X_background
    )

    shap_values = explainer.shap_values(X_eval, nsamples=20)
    shap_values = flatten_shap_values(shap_values)

    sigma = 0.05 / max(epsilon, 1.0)
    noise = np.random.normal(0, sigma, size=shap_values.shape)
    shap_values = shap_values + noise

    importance = np.mean(np.abs(shap_values), axis=0)
    ranked_idx = np.argsort(importance)[::-1][:top_k]

    top_features = [
        [str(feature_names[int(i)]), float(importance[i])]
        for i in ranked_idx
    ]

    return top_features

def dp_lime_feature_importance(model, X_train_ref, X_instance, feature_names, class_names=None, top_k=10, epsilon=2.0):
    """
    DP-LIME style local explanation:
    - real model probability function
    - local explanation for one sample
    - add Gaussian noise to weights
    """
    model.eval()

    explainer = LimeTabularExplainer(
        training_data=X_train_ref,
        feature_names=feature_names,
        class_names=class_names,
        mode="classification",
        discretize_continuous=True
    )

    def predict_fn(x):
        return _predict_fn(model, x)

    exp = explainer.explain_instance(
        X_instance,
        predict_fn,
        num_features=top_k
    )

    raw_items = exp.as_list()

    parsed = []
    for text, weight in raw_items:
        parsed.append([str(text), float(weight)])

    sigma = 1.0 / max(epsilon, 1.0)
    noisy = []
    for text, weight in parsed:
        noisy_weight = weight + float(np.random.normal(0, sigma))
        noisy.append([text, noisy_weight])

    noisy = sorted(noisy, key=lambda x: abs(x[1]), reverse=True)[:top_k]
    return noisy

def dp_kernel_shap_feature_importance(model, X_sample, feature_names, top_k=10, epsilon=2.0):
    """
    DP-KernelSHAP style surrogate explanation:
    - use model predictions on a safe subset
    - fit a Ridge surrogate
    - add DP-style Gaussian noise to coefficients
    """
    model.eval()

    with torch.no_grad():
        preds = model(torch.tensor(X_sample[:200], dtype=torch.float32)).detach().cpu().numpy()

    surrogate = Ridge(alpha=1.0)
    surrogate.fit(X_sample[:200], preds.argmax(axis=1))

    coefs = surrogate.coef_

    if isinstance(coefs, np.ndarray) and coefs.ndim > 1:
        coefs = np.mean(np.abs(coefs), axis=0)
    else:
        coefs = np.abs(coefs)

    sigma = 1.0 / max(epsilon, 1.0)
    noise = np.random.normal(0, sigma, size=coefs.shape)
    coefs = coefs + noise

    importance = np.abs(coefs)
    ranked_idx = np.argsort(importance)[::-1][:top_k]

    top_features = [
        [str(feature_names[int(i)]), float(coefs[i])]
        for i in ranked_idx
    ]

    return top_features

def cohort_explainability(X_sample, n_clusters=5):
    """
    Privacy-preserved cohort explainability using KMeans clustering.
    Returns cluster labels and counts.
    """
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = kmeans.fit_predict(X_sample)

    unique, counts = np.unique(labels, return_counts=True)

    cohorts = []
    for label, count in zip(unique, counts):
        cohorts.append({
            "cluster": int(label),
            "count": int(count),
        })

    cohorts = sorted(cohorts, key=lambda x: x["cluster"])
    return cohorts

def dp_treeshap_feature_importance(model, X_sample, feature_names, top_k=10, epsilon=2.0):
    """
    DP-TreeSHAP-style surrogate explanation:
    - fit a shallow decision tree on model predictions
    - use tree feature importances
    - add DP-style Gaussian noise
    """
    model.eval()

    with torch.no_grad():
        preds = model(torch.tensor(X_sample[:300], dtype=torch.float32))
        pred_labels = preds.argmax(dim=1).cpu().numpy()

    tree = DecisionTreeClassifier(
        max_depth=4,
        min_samples_leaf=10,
        random_state=42
    )
    tree.fit(X_sample[:300], pred_labels)

    importances = tree.feature_importances_

    sigma = 1.0 / max(epsilon, 1.0)
    noise = np.random.normal(0, sigma, size=importances.shape)
    noisy_importances = importances + noise

    ranked_idx = np.argsort(np.abs(noisy_importances))[::-1][:top_k]

    top_features = [
        [str(feature_names[int(i)]), float(noisy_importances[i])]
        for i in ranked_idx
    ]

    return top_features