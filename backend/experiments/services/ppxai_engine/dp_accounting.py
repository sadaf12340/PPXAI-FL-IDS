def run_dp_accounting_summary(
    epsilon_train: float = 5.0,
    epsilon_explain: float = 2.0,
    delta: float = 1e-5,
):
    epsilon_total = round(float(epsilon_train) + float(epsilon_explain), 3)

    summary_rows = [
        {
            "phase": "Training (DP-SGD)",
            "epsilon": float(epsilon_train),
            "delta": float(delta),
            "mechanism": "Gaussian",
        },
        {
            "phase": "Explainability (DP-SHAP/LIME)",
            "epsilon": float(epsilon_explain),
            "delta": float(delta),
            "mechanism": "Gaussian",
        },
    ]

    return {
        "status": "success",
        "epsilon_train": float(epsilon_train),
        "epsilon_explain": float(epsilon_explain),
        "delta": float(delta),
        "epsilon_total": float(epsilon_total),
        "summary": summary_rows,
    }