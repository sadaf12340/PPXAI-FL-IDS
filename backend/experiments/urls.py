from django.urls import path
from .views_ppxai import (
    run_ppxai_experiment,
    get_experiment,
    run_explainability,
    run_calibration,
    run_privacy_attack,
    run_isotonic_calibration_view,
)
from .views_history import list_experiments
from .views_admin import (
    admin_login,
    admin_logout,
    admin_me,
    delete_experiment,
    clear_experiment_results,
)




urlpatterns = [
    path("ppxai/run/", run_ppxai_experiment),
    path("ppxai/experiment/<uuid:experiment_id>/", get_experiment),

    path("xai/run/", run_explainability),
    path("calibration/run/", run_calibration),
    path("calibration/isotonic/", run_isotonic_calibration_view),
    path("privacy-attack/run/", run_privacy_attack),
    

    path("experiments/", list_experiments),
    path("experiments/<uuid:experiment_id>/", get_experiment),

    # admin auth
    path("admin/login/", admin_login),
    path("admin/logout/", admin_logout),
    path("admin/me/", admin_me),

    # admin controls
    path("admin/delete/<uuid:experiment_id>/", delete_experiment),
    path("admin/clear-results/<uuid:experiment_id>/", clear_experiment_results),
]