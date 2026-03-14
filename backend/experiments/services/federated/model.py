import torch
import torch.nn as nn

class IDSModel(nn.Module):
    def __init__(self, input_dim, num_classes):
        super(IDSModel, self).__init__()

        self.network = nn.Sequential(
            nn.Linear(input_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Linear(128, num_classes)
        )

    def forward(self, x):
        return self.network(x)