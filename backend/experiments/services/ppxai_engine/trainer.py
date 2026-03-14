import copy
import gc
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
import time
from torch.utils.data import DataLoader, TensorDataset
from .model import IDSModel
from .dp_engine import make_model_private, get_epsilon
from .he_engine import HEEngine
from .evaluator import evaluate_model


class FederatedTrainer:
    def __init__(self, input_dim, num_classes, mode="baseline",
                 epsilon_target=None, delta=1e-5, max_grad_norm=1.0):
        self.mode = mode
        self.global_model = IDSModel(input_dim, num_classes)
        self.he_engine = HEEngine() if mode == "ppxai" else None

        # ✅ store DP knobs
        self.epsilon_target = epsilon_target
        self.delta = delta
        self.max_grad_norm = max_grad_norm

    def _train_local(self, base_model, X, y, epochs=1, batch_size=512):
        if self.mode in ["dp", "ppxai"]:
            batch_size = 512

        model = copy.deepcopy(base_model)
        model.train()

        # ensure numeric y
        if not isinstance(y, np.ndarray):
            y = np.array(y)
        if y.dtype.kind in {"U", "S", "O"}:
            raise ValueError("y contains string labels. Encode labels before training.")

        X_tensor = torch.tensor(X, dtype=torch.float32)
        y_tensor = torch.tensor(y.astype(np.int64), dtype=torch.long)

        dataset = TensorDataset(X_tensor, y_tensor)
        loader = DataLoader(dataset, batch_size=batch_size, shuffle=True)

        privacy_engine = None
        if self.mode in ["dp", "ppxai"]:
            try:
                model, optimizer, loader, privacy_engine = make_model_private(
                model,
                loader,
                epsilon_target=self.epsilon_target,
                delta=self.delta,
                max_grad_norm=self.max_grad_norm,
                epochs=epochs
            )
            except Exception as e:
                print("⚠️ DP setup failed, training without DP this round:", str(e))
                optimizer = optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)
                privacy_engine = None
        else:
            optimizer = optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)
            privacy_engine = None

        criterion = nn.CrossEntropyLoss()
        start = time.time()
        for _ in range(epochs):
            for xb, yb in loader:
                optimizer.zero_grad()
                logits = model(xb)
                loss = criterion(logits, yb)
                loss.backward()
                optimizer.step()
        local_time = time.time() - start
        eps = get_epsilon(privacy_engine, self.delta) if privacy_engine is not None else None

        # clean opacus prefix
        clean_state = {}
        for k, v in model.state_dict().items():
            nk = k.replace("_module.", "") if k.startswith("_module.") else k
            clean_state[nk] = v.detach().cpu()

        return clean_state, eps, local_time

    def _aggregate(self, client_states):
    # PPXAI mode: try HE aggregation first
        if self.mode == "ppxai" and self.he_engine is not None:
            try:
                t0 = time.time()
                out = self.he_engine.secure_aggregate(client_states)
                he_time = time.time() - t0
                return out, he_time
            except Exception as e:
                print("⚠️ PPXAI HE failed, fallback to plaintext avg:", str(e))

    # baseline / dp / ppxai-fallback -> normal averaging
        avg = copy.deepcopy(client_states[0])
        for k in avg:
            for i in range(1, len(client_states)):
                avg[k] += client_states[i][k]
            avg[k] = avg[k] / len(client_states)

        return avg, 0.0

    def train(self, clients, X_val, y_val, rounds=8, local_epochs=1, sample_fraction=0.3):
        history = {
    "accuracy": [],
    "f1": [],
    "epsilon": [],
    "round_time": [],
    "local_time_mean": [],
    "he_time": [],
    "he_used": [],
}

        for r in range(rounds):
            round_start = time.time()
            client_states = []
            epsilons = []
            local_times = []
            for Xc, yc in clients:
                n = int(len(Xc) * sample_fraction)
                n = max(n, 256)  # avoid super tiny local sets
                idx = np.random.choice(len(Xc), min(n, len(Xc)), replace=False)
                X_sub = Xc[idx]
                y_sub = yc[idx]

                state, eps, local_time = self._train_local(
    self.global_model, X_sub, y_sub, epochs=local_epochs
)
                client_states.append(state)
                if eps is not None:
                    epsilons.append(eps)
                local_times.append(local_time)
            new_state, he_time = self._aggregate(client_states)
            self.global_model.load_state_dict(new_state)

            metrics = evaluate_model(self.global_model, X_val, y_val)
            history["accuracy"].append(float(metrics["accuracy"]))
            history["f1"].append(float(metrics["f1"]))

            history["epsilon"].append(float(np.mean(epsilons)) if epsilons else None)
            history["local_time_mean"].append(float(np.mean(local_times)) if local_times else 0.0)
            history["he_time"].append(float(he_time))
            history["he_used"].append(bool(self.mode == "ppxai" and he_time > 0))
            history["round_time"].append(float(time.time() - round_start))
            eps_show = history["epsilon"][-1]
            print(
                f"Round {r+1}/{rounds}: Acc={metrics['accuracy']:.4f}, F1={metrics['f1']:.4f}, "
                f"eps={eps_show if eps_show is not None else '—'}, "
                f"he_time={he_time:.3f}s, round_time={history['round_time'][-1]:.3f}s"
            )

            gc.collect()

        return self.global_model, history