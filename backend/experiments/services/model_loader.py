import os
import torch
from experiments.models import Experiment
from experiments.services.ppxai_engine.model import IDSModel


def load_experiment_model(experiment_id):
    """
    Load trained checkpoint for a completed experiment.
    Returns: (model, experiment)
    """
    try:
        exp = Experiment.objects.get(id=experiment_id)
    except Experiment.DoesNotExist:
        raise ValueError("Experiment not found")

    if not exp.model_path:
        raise ValueError("No saved model path for this experiment")

    if not os.path.exists(exp.model_path):
        raise ValueError("Saved model file does not exist")

    state_dict = torch.load(exp.model_path, map_location="cpu")

    # Infer model shape directly from checkpoint
    input_dim = state_dict["fc1.weight"].shape[1]
    num_classes = state_dict["out.weight"].shape[0]

    model = IDSModel(input_dim, num_classes)
    model.load_state_dict(state_dict)
    model.eval()

    return model, exp