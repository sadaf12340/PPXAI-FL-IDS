from sklearn.ensemble import RandomForestClassifier


def train_baseline(X_train, y_train):
    """
    Baseline centralized training (no privacy, no federated yet).
    """

    print("🚀 Training Baseline RandomForest...")

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=None,
        n_jobs=-1,
        class_weight="balanced",
        random_state=42
    )

    model.fit(X_train, y_train)

    print("✅ Baseline training complete.")

    return model