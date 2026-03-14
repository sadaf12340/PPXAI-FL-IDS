import torch
import numpy as np
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score


def evaluate_model(model, X_test, y_test):

    print("📊 Evaluating model...")

    # If model is PyTorch
    if isinstance(model, torch.nn.Module):

        model.eval()

        with torch.no_grad():
            X_tensor = torch.tensor(X_test, dtype=torch.float32)
            outputs = model(X_tensor)
            _, predicted = torch.max(outputs, 1)
            y_pred = predicted.numpy()

    else:
        # sklearn model
        y_pred = model.predict(X_test)

    metrics = {
        "accuracy": accuracy_score(y_test, y_pred),
        "precision": precision_score(y_test, y_pred, average="weighted", zero_division=0),
        "recall": recall_score(y_test, y_pred, average="weighted", zero_division=0),
        "f1_score": f1_score(y_test, y_pred, average="weighted", zero_division=0),
    }

    print("✅ Evaluation complete.")

    return metrics