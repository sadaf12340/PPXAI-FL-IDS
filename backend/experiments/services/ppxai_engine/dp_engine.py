import torch
import torch.optim as optim
from opacus import PrivacyEngine
from opacus.validators import ModuleValidator

def make_model_private(model, data_loader, *, epsilon_target, delta, max_grad_norm, epochs, lr=1e-3):
    """
    Uses Opacus 'make_private_with_epsilon' to target an epsilon.
    """
    if not ModuleValidator.is_valid(model):
        model = ModuleValidator.fix(model)

    optimizer = optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)

    privacy_engine = PrivacyEngine()

    # If epsilon_target is None -> fallback to standard DP with a default noise multiplier
    if epsilon_target is None:
        model, optimizer, data_loader = privacy_engine.make_private(
            module=model,
            optimizer=optimizer,
            data_loader=data_loader,
            noise_multiplier=1.0,
            max_grad_norm=max_grad_norm,
        )
        return model, optimizer, data_loader, privacy_engine

    model, optimizer, data_loader = privacy_engine.make_private_with_epsilon(
        module=model,
        optimizer=optimizer,
        data_loader=data_loader,
        target_epsilon=float(epsilon_target),
        target_delta=float(delta),
        epochs=int(epochs),
        max_grad_norm=float(max_grad_norm),
    )

    return model, optimizer, data_loader, privacy_engine


def get_epsilon(privacy_engine, delta):
    if privacy_engine is None:
        return None
    try:
        return float(privacy_engine.get_epsilon(delta=float(delta)))
    except Exception:
        return None