import torch
import torch.nn as nn
import torch.nn.functional as F

class IDSModel(nn.Module):
    def __init__(self, input_dim, num_classes):
        super().__init__()
        self.fc1 = nn.Linear(input_dim, 256)
        self.gn1 = nn.GroupNorm(16, 256)
        self.drop1 = nn.Dropout(0.3)

        self.fc2 = nn.Linear(256, 128)
        self.gn2 = nn.GroupNorm(8, 128)
        self.drop2 = nn.Dropout(0.3)

        self.out = nn.Linear(128, num_classes)

    def forward(self, x):
        x = F.relu(self.gn1(self.fc1(x)))
        x = self.drop1(x)
        x = F.relu(self.gn2(self.fc2(x)))
        x = self.drop2(x)
        return self.out(x)