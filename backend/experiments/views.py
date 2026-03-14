from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Experiment
import random

@api_view(['POST'])
def start_experiment(request):
    name = request.data.get("name", "Test Experiment")
    dataset = request.data.get("dataset", "CICIoT2023")
    model_type = request.data.get("model_type", "RandomForest")

    # Dummy metrics for now (real ML pipeline will replace this)
    accuracy = round(random.uniform(0.85, 0.99), 4)
    precision = round(random.uniform(0.80, 0.99), 4)
    recall = round(random.uniform(0.80, 0.99), 4)
    f1_score = round(random.uniform(0.80, 0.99), 4)

    experiment = Experiment.objects.create(
        name=name,
        dataset=dataset,
        model_type=model_type,
        accuracy=accuracy,
        precision=precision,
        recall=recall,
        f1_score=f1_score
    )

    return Response({
        "id": experiment.id,
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1_score": f1_score
    })