import torch


class FederatedClient:

    def __init__(
        self,
        model,
        loader,
        device="cpu",
        use_dp=False,
        epsilon=1.0,
        clip_norm=1.0
    ):
        self.model = model
        self.loader = loader
        self.device = device
        self.use_dp = use_dp
        self.epsilon = epsilon
        self.clip_norm = clip_norm

    def train(self, epochs=1):

        self.model.to(self.device)
        self.model.train()

        optimizer = torch.optim.Adam(self.model.parameters())
        criterion = torch.nn.CrossEntropyLoss()

        for _ in range(epochs):
            for X_batch, y_batch in self.loader:

                X_batch = X_batch.to(self.device)
                y_batch = y_batch.to(self.device)

                optimizer.zero_grad()
                outputs = self.model(X_batch)
                loss = criterion(outputs, y_batch)

                loss.backward()

                # 🔐 Differential Privacy Block
                if self.use_dp:
                    for param in self.model.parameters():
                        if param.grad is not None:

                            # Clip gradient
                            grad_norm = torch.norm(param.grad)
                            clip_coef = self.clip_norm / (grad_norm + 1e-6)

                            if clip_coef < 1:
                                param.grad.data.mul_(clip_coef)

                            # Add Gaussian noise
                            noise = torch.normal(
                                mean=0,
                                std=self.clip_norm / self.epsilon,
                                size=param.grad.shape,
                                device=self.device
                            )

                            param.grad.data.add_(noise)

                optimizer.step()

        return self.model.state_dict()