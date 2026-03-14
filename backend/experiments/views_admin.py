import os
from django.contrib.auth import authenticate, login, logout
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import Experiment


def is_admin_user(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


@api_view(["GET"])
def admin_me(request):
    user = request.user
    if not is_admin_user(user):
        return Response(
            {
                "authenticated": False,
                "is_admin": False,
            },
            status=200,
        )

    return Response(
        {
            "authenticated": True,
            "is_admin": True,
            "username": user.username,
        },
        status=200,
    )


@api_view(["POST"])
def admin_login(request):
    username = request.data.get("username", "").strip()
    password = request.data.get("password", "").strip()

    if not username or not password:
        return Response(
            {"error": "username and password are required"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = authenticate(request, username=username, password=password)
    if user is None:
        return Response(
            {"error": "Invalid credentials"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    if not (user.is_staff or user.is_superuser):
        return Response(
            {"error": "You do not have admin access"},
            status=status.HTTP_403_FORBIDDEN,
        )

    login(request, user)

    return Response(
        {
            "message": "Login successful",
            "authenticated": True,
            "is_admin": True,
            "username": user.username,
        },
        status=200,
    )


@api_view(["POST"])
def admin_logout(request):
    logout(request)
    return Response({"message": "Logout successful"}, status=200)


@api_view(["DELETE"])
def delete_experiment(request, experiment_id):
    if not is_admin_user(request.user):
        return Response(
            {"error": "Admin authentication required"},
            status=status.HTTP_403_FORBIDDEN,
        )

    try:
        exp = Experiment.objects.get(id=experiment_id)

        if exp.model_path and os.path.exists(exp.model_path):
            try:
                os.remove(exp.model_path)
            except Exception:
                pass

        exp.delete()
        return Response({"message": "Experiment deleted"}, status=200)

    except Experiment.DoesNotExist:
        return Response({"error": "Experiment not found"}, status=404)


@api_view(["POST"])
def clear_experiment_results(request, experiment_id):
    if not is_admin_user(request.user):
        return Response(
            {"error": "Admin authentication required"},
            status=status.HTTP_403_FORBIDDEN,
        )

    try:
        exp = Experiment.objects.get(id=experiment_id)

        exp.xai_results = {}
        exp.calibration_results = {}
        exp.privacy_attack_results = {}
        exp.save()

        return Response({"message": "Experiment results cleared"}, status=200)

    except Experiment.DoesNotExist:
        return Response({"error": "Experiment not found"}, status=404)