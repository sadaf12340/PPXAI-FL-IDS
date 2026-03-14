// src/pages/Architecture.js
import React from "react";
import "./Architecture.css";

const pipeline = [
  {
    step: "01",
    title: "Client Nodes",
    text: "Distributed edge-IoT clients locally train IDS models on sampled network traffic without sharing raw data.",
  },
  {
    step: "02",
    title: "DP Local Training",
    text: "Each client applies differential privacy with gradient clipping and noise injection to protect sensitive patterns.",
  },
  {
    step: "03",
    title: "HE Secure Aggregation",
    text: "Client model updates are aggregated through chunked CKKS homomorphic encryption, protecting aggregation from exposure.",
  },
  {
    step: "04",
    title: "Global Model Update",
    text: "The server reconstructs the global IDS model from aggregated encrypted client updates.",
  },
  {
    step: "05",
    title: "Evaluation & Trust Layer",
    text: "The system evaluates utility, privacy cost, calibration behaviour, and attack resistance across experiment modes.",
  },
];

const modules = [
  {
    title: "Federated Learning Engine",
    desc: "Coordinates rounds, client sampling, local epochs, and global aggregation without centralizing raw traffic data.",
  },
  {
    title: "Differential Privacy Engine",
    desc: "Uses Opacus-based private training to track ε privacy spending while preserving utility as much as possible.",
  },
  {
    title: "Homomorphic Encryption Engine",
    desc: "Performs chunked CKKS secure aggregation so client model updates can be combined under encrypted processing.",
  },
  {
    title: "Evaluation Engine",
    desc: "Computes Accuracy, F1, ROC-AUC, PR-AUC, Brier score, runtime, and privacy-related metrics.",
  },
  {
    title: "Experiment Dashboard",
    desc: "Visualizes training curves, privacy cost, runtime overhead, and aggregation status for Baseline, DP, and PPXAI.",
  },
  {
    title: "Trust & Analysis Layer",
    desc: "Connects explainability, calibration, and privacy attack analysis so the IDS is not only accurate but trustworthy.",
  },
];

export default function Architecture() {
  return (
    <div className="archRoot">
      <div className="archCard">
        <section className="archHero">
          <div className="archBadge">System Architecture</div>
          <h1>PPXAI-FL IDS Architecture</h1>
          <p>
            A privacy-preserving explainable federated intrusion detection
            architecture for edge-IoT environments, combining distributed
            learning, differential privacy, and homomorphic secure aggregation.
          </p>
        </section>

        <section>
          <div className="sectionTitle">End-to-End Pipeline</div>
          <div className="pipelineGrid">
            {pipeline.map((item) => (
              <div key={item.step} className="pipelineCard">
                <div className="stepNo">{item.step}</div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Core Architectural Modules</div>
          <div className="moduleGrid">
            {modules.map((m) => (
              <div key={m.title} className="moduleCard">
                <h3>{m.title}</h3>
                <p>{m.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Mode Comparison</div>
          <div className="compareGrid">
            <div className="compareCard">
              <div className="compareHead">Baseline</div>
              <p>Standard federated learning with plain aggregation.</p>
              <ul>
                <li>Fastest runtime</li>
                <li>No formal privacy guarantees</li>
                <li>No encrypted aggregation</li>
              </ul>
            </div>

            <div className="compareCard">
              <div className="compareHead">DP</div>
              <p>Differentially private local training with privacy accounting.</p>
              <ul>
                <li>Tracks ε privacy budget</li>
                <li>Improved privacy protection</li>
                <li>Higher computational overhead</li>
              </ul>
            </div>

            <div className="compareCard highlightCard">
              <div className="compareHead">PPXAI (DP + HE)</div>
              <p>Full privacy-preserving pipeline with encrypted secure aggregation.</p>
              <ul>
                <li>Differential privacy during local training</li>
                <li>Homomorphic encrypted aggregation</li>
                <li>Most secure research mode</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}