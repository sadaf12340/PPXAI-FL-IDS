// src/pages/Dataset.js
import React from "react";
import "./Dataset.css";

const splits = [
  {
    title: "Training Split",
    text: "Used for local client-side federated training. Clients receive sampled partitions from the training data instead of sharing raw traffic centrally.",
  },
  {
    title: "Validation Split",
    text: "Used during federated rounds to monitor convergence, utility, and privacy-aware performance trends across experiment modes.",
  },
  {
    title: "Test Split",
    text: "Used for final evaluation after aggregation to compute Accuracy, F1, ROC-AUC, PR-AUC, and calibration-related metrics.",
  },
];

const datasetFacts = [
  {
    label: "Dataset",
    value: "CICIoT23",
  },
  {
    label: "Domain",
    value: "IoT Network Intrusion Detection",
  },
  {
    label: "Learning Setup",
    value: "Multiclass Classification",
  },
  {
    label: "Usage in Project",
    value: "Baseline, DP, and PPXAI experiments",
  },
];

const challenges = [
  {
    title: "Class Imbalance",
    desc: "Intrusion datasets often contain uneven class frequencies, which makes Accuracy alone insufficient and increases the importance of F1 and PR-AUC.",
  },
  {
    title: "Many Attack Categories",
    desc: "The IDS must distinguish among multiple traffic behaviours and attack classes, which makes multiclass evaluation essential.",
  },
  {
    title: "Privacy Sensitivity",
    desc: "Network traffic features can encode sensitive behavioural patterns, making privacy-preserving learning particularly important.",
  },
  {
    title: "Edge-IoT Relevance",
    desc: "The dataset is suitable for evaluating distributed learning and privacy-aware IDS scenarios where IoT devices cannot freely share raw traffic.",
  },
];

export default function Dataset() {
  return (
    <div className="datasetRoot">
      <div className="datasetCard">
        <section className="datasetHero">
          <div className="datasetBadge">Research Dataset</div>
          <h1>CICIoT23 Dataset</h1>
          <p>
            The PPXAI-FL IDS platform is built around the CICIoT23 intrusion
            detection dataset to evaluate federated utility, privacy cost,
            encrypted aggregation overhead, and trust-oriented IDS behaviour in
            edge-IoT environments.
          </p>
        </section>

        <section>
          <div className="sectionTitle">Dataset Overview</div>
          <div className="factsGrid">
            {datasetFacts.map((item) => (
              <div key={item.label} className="factCard">
                <div className="factLabel">{item.label}</div>
                <div className="factValue">{item.value}</div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="sectionTitle">How the Dataset is Used</div>
          <div className="splitGrid">
            {splits.map((item) => (
              <div key={item.title} className="splitCard">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Why This Dataset Matters</div>
          <div className="challengeGrid">
            {challenges.map((item) => (
              <div key={item.title} className="challengeCard">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Evaluation Implications</div>
          <div className="evalPanel">
            <p>
              Because intrusion datasets can be highly imbalanced and multiclass,
              strong evaluation should go beyond plain Accuracy. In this project,
              the dataset motivates the use of:
            </p>

            <div className="metricTags">
              <span>Accuracy</span>
              <span>F1-Score</span>
              <span>ROC-AUC</span>
              <span>PR-AUC</span>
              <span>Brier Score</span>
              <span>ε Privacy Budget</span>
            </div>

            <p>
              This makes the dataset page directly connected to the Experiment,
              Result, Calibration, and Privacy Attack modules of the platform.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}