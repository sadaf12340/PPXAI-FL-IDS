# PPXAI-FL: Privacy-Preserving Explainable Federated Learning for IoT Intrusion Detection

This repository contains the implementation of **PPXAI-FL**, a privacy-preserving explainable federated learning framework for **IoT intrusion detection** using the **CICIoT2023 dataset**.

The project integrates **Federated Learning, Differential Privacy, Homomorphic Encryption, and Explainable AI** to build a trustworthy intrusion detection system.

The system is implemented as a **full-stack research platform** with a Django backend and React frontend that allows running experiments, analyzing results, and visualizing explainability outputs.

---

# Research Objective

The goal of this project is to design a **privacy-preserving and interpretable intrusion detection system** for IoT networks.

The framework evaluates the trade-off between:

- Privacy
- Utility
- Explainability
- Communication overhead

---

# Key Technologies

The system combines multiple modern AI and security techniques:

### Federated Learning
Decentralized model training across multiple simulated IoT clients without sharing raw data.

### Differential Privacy
DP-SGD is applied during training to provide formal privacy guarantees.

### Secure Aggregation
Homomorphic Encryption protects model updates during aggregation.

### Explainable AI
Multiple explainability techniques are integrated:

- Gradient Attribution
- SHAP
- LIME
- KernelSHAP
- DP-TreeSHAP
- Cohort Explainability

### Calibration & Trust Analysis
The system evaluates model reliability using:

- Expected Calibration Error (ECE)
- Brier Score
- Isotonic Calibration

### Privacy Attacks
Membership Inference Attacks are used to evaluate privacy leakage.

---

# Dataset
Dataset: CICIoT2023
Download from: https://www.unb.ca/cic/datasets/iotdataset-2023.html
Place the dataset in:

backend/datasets/CICIOT23/

This project uses the **CICIoT2023 dataset**, a large-scale IoT network intrusion detection dataset.

Dataset location in the project: backend/datasets/CICIOT23/
The dataset is used to simulate realistic IoT network traffic and evaluate IDS performance.

---

# Project Architecture


Project/
│
├── backend/
│ ├── experiments/
│ │ ├── services/
│ │ │ ├── ppxai_engine/
│ │ │ ├── xai_service.py
│ │ │ ├── calibration_service.py
│ │ │ ├── privacy_attack_service.py
│ │ │ └── isotonic_service.py
│ │ ├── models.py
│ │ └── views.py
│ │
│ ├── datasets/
│ │ └── CICIOT23/
│ │ ├── train.csv
│ │ └── test.csv
│ │
│ └── saved_models/
│
├── frontend/
│ ├── src/
│ │ ├── pages/
│ │ │ ├── Experiment.js
│ │ │ ├── Result.js
│ │ │ └── Explainability.js
│ │ └── components/
│
├── requirements.txt
└── README.md



---

# Features

The system provides the following capabilities:

- Federated IDS training across multiple clients
- Differential Privacy accounting
- Secure aggregation using homomorphic encryption
- Multiple explainability engines
- Cohort-based traffic analysis
- Model calibration analysis
- Membership inference privacy attack evaluation
- Web interface for running experiments

---

# Experiment Pipeline

The complete pipeline includes:

1. Dataset loading and preprocessing
2. Client data partitioning
3. Federated model training
4. Secure aggregation of client models
5. Model evaluation on test data
6. Explainability analysis
7. Calibration assessment
8. Privacy attack evaluation

---

# Running the Backend

Navigate to backend folder:

---

# Features

The system provides the following capabilities:

- Federated IDS training across multiple clients
- Differential Privacy accounting
- Secure aggregation using homomorphic encryption
- Multiple explainability engines
- Cohort-based traffic analysis
- Model calibration analysis
- Membership inference privacy attack evaluation
- Web interface for running experiments

---

# Experiment Pipeline

The complete pipeline includes:

1. Dataset loading and preprocessing
2. Client data partitioning
3. Federated model training
4. Secure aggregation of client models
5. Model evaluation on test data
6. Explainability analysis
7. Calibration assessment
8. Privacy attack evaluation

---

# Running the Backend

Navigate to backend folder:
Install dependencies: pip install -r requirements.txt
Run database migrations: python manage.py migrate
Start the Django server: python manage.py runserver

Backend API will be available at: http://127.0.0.1:8000/

---

# Running the Frontend

Navigate to frontend folder:
Install dependencies: npm install
Start the development server: npm start

Frontend will run at:
http://localhost:3000/


---

# Experiment Interface

The web interface allows users to:

- Launch federated experiments
- Select privacy settings
- Run explainability methods
- Evaluate calibration
- Perform privacy attack analysis
- Visualize experiment results

---

# Privacy Accounting

The framework tracks privacy budget consumption across:

- Training (DP-SGD)
- Explainability mechanisms

Total privacy budget is reported as: ε_total = ε_train + ε_explain


---

# Research Context

This implementation supports research on **privacy-preserving explainable AI for network security systems**.

The system evaluates the balance between:

- Model performance
- Privacy guarantees
- Explainability fidelity
- System overhead

---

# Author

Research implementation by **Sadaf**.

---

# License

This repository is intended for academic and research purposes.

