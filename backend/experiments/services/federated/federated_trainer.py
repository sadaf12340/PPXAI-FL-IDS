import torch
from torch.utils.data import DataLoader, TensorDataset
from sklearn.model_selection import StratifiedKFold
import numpy as np

from .model import IDSModel
from .client import FederatedClient
from .server import FederatedServer


def train_federated(
    X_train,
    y_train,
    num_classes,
    rounds=8,
    local_epochs=1,
    use_dp=False,
    epsilon=1.0,
    clip_norm=1.0
):

    device = "cuda" if torch.cuda.is_available() else "cpu"

    X_train = torch.tensor(X_train, dtype=torch.float32)
    y_train = torch.tensor(y_train, dtype=torch.long)

    # ---- Create 3 Stratified Clients ----
    skf = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)

    client_loaders = []

    for _, client_idx in skf.split(X_train, y_train):
        X_client = X_train[client_idx]
        y_client = y_train[client_idx]

        dataset = TensorDataset(X_client, y_client)
        loader = DataLoader(dataset, batch_size=512, shuffle=True)
        client_loaders.append(loader)

    # ---- Initialize Global Model ----
    input_dim = X_train.shape[1]
    global_model = IDSModel(input_dim, num_classes)
    server = FederatedServer(global_model)

    # ---- Federated Training ----
    for round_num in range(rounds):
        print(f"🔁 Federated Round {round_num+1}/{rounds}")

        client_weights = []

        for loader in client_loaders:
            local_model = IDSModel(input_dim, num_classes)
            local_model.load_state_dict(global_model.state_dict())

            client = FederatedClient(
            local_model,
            loader,
            device=device,
            use_dp=use_dp,
            epsilon=epsilon,
            clip_norm=clip_norm
            )
            updated_weights = client.train(epochs=local_epochs)

            client_weights.append(updated_weights)

        server.aggregate(client_weights)

    print("✅ Federated training complete.")

    return global_model