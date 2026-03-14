import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATASET_PATH = BASE_DIR / "datasets" / "CICIOT23"

MAX_TRAIN_SAMPLES = 200_000  # controlled training size


def load_data():
    """
    Loads dataset with controlled sampling for training.
    """

    train_path = DATASET_PATH / "train.csv"
    test_path = DATASET_PATH / "test.csv"

    if not train_path.exists():
        raise FileNotFoundError(f"Train file not found at {train_path}")

    if not test_path.exists():
        raise FileNotFoundError(f"Test file not found at {test_path}")

    print("📂 Loading training data (sampled)...")

    # Load only necessary rows (efficient)
    train_df = pd.read_csv(train_path)

    if len(train_df) > MAX_TRAIN_SAMPLES:
        train_df = train_df.sample(n=MAX_TRAIN_SAMPLES, random_state=42)

    print(f"✅ Training shape after sampling: {train_df.shape}")

    print("📂 Loading test data...")
    test_df = pd.read_csv(test_path)

    print(f"✅ Test shape: {test_df.shape}")

    return train_df, test_df