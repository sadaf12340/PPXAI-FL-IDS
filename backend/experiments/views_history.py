from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import Experiment
from .serializers import ExperimentSerializer
import os

@api_view(["GET"])
def list_experiments(request):
    qs = Experiment.objects.all().order_by("-created_at")
    return Response(ExperimentSerializer(qs, many=True).data)

@api_view(["GET"])
def get_experiment(request, experiment_id):
    try:
        exp = Experiment.objects.get(id=experiment_id)
    except Experiment.DoesNotExist:
        return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
    return Response(ExperimentSerializer(exp).data)

@api_view(["DELETE"])
def delete_experiment(request, experiment_id):
    try:
        exp = Experiment.objects.get(id=experiment_id)

        # delete saved model file if exists
        if exp.model_path and os.path.exists(exp.model_path):
            os.remove(exp.model_path)

        exp.delete()

        return Response({"message": "Experiment deleted"})

    except Experiment.DoesNotExist:
        return Response({"error": "Experiment not found"}, status=404)


@api_view(["POST"])
def clear_experiment_results(request, experiment_id):
    """
    Clears stored analysis results (XAI / calibration / privacy attack)
    """
    try:
        exp = Experiment.objects.get(id=experiment_id)

        exp.xai_results = {}
        exp.calibration_results = {}
        exp.privacy_attack_results = {}

        exp.save()

        return Response({"message": "Experiment results cleared"})

    except Experiment.DoesNotExist:
        return Response({"error": "Experiment not found"}, status=404)