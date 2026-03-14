import uuid
from django.db import models

class Experiment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    mode = models.CharField(max_length=20, default="baseline")  # baseline/dp/ppxai
    rounds = models.IntegerField(default=8)
    clients = models.IntegerField(default=3)
    local_epochs = models.IntegerField(default=1)
    sample_fraction = models.FloatField(default=0.3)
    runtime = models.FloatField(null=True, blank=True)

    # DP params
    epsilon_target = models.FloatField(null=True, blank=True)
    delta = models.FloatField(null=True, blank=True)
    max_grad_norm = models.FloatField(null=True, blank=True)

    status = models.CharField(max_length=20, default="completed")  # completed/failed/running
    error = models.TextField(null=True, blank=True)

    # Main experiment outputs
    history = models.JSONField(default=dict, blank=True)
    test_metrics = models.JSONField(default=dict, blank=True)
    model_path = models.CharField(max_length=500, blank=True, null=True)

    # Linked analysis outputs
    xai_results = models.JSONField(default=dict, blank=True)
    calibration_results = models.JSONField(default=dict, blank=True)
    privacy_attack_results = models.JSONField(default=dict, blank=True)
    dp_accounting = models.JSONField(default=dict, blank=True)
    
    def __str__(self):
        return f"{self.id} ({self.mode})"