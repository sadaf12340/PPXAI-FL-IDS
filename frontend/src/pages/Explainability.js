import React, { useState } from "react";
import { api } from "../api";
import "./Explainability.css";

const methods = [
  {
    key: "gradient",
    title: "Gradient Attribution",
    tag: "Live Now",
    glow: "blue",
    desc: "Real experiment-linked feature sensitivity using the saved model checkpoint.",
  },
  {
    key: "shap",
    title: "DP-SHAP",
    tag: "Live Now",
    glow: "cyan",
    desc: "Privacy-aware SHAP attribution using safe subsets and differential-noise style perturbation.",
  },
  {
    key: "lime",
    title: "LIME",
    tag: "Live Now",
    glow: "purple",
    desc: "Local surrogate explanation for one prediction instance at a time.",
  },
    {
    key: "kernelshap",
    title: "DP-KernelSHAP",
    tag: "Live Now",
    glow: "violet",
    desc: "Privacy-aware surrogate explanation using Ridge-based KernelSHAP style attribution.",
  },
    {
    key: "cohort",
    title: "Cohort Explainability",
    tag: "Live Now",
    glow: "green",
    desc: "Privacy-preserved traffic grouping using KMeans-based cohort analysis.",
  },
  {
    key: "dp-treeshap",
    title: "DP-TreeSHAP",
    tag: "Live Now",
    glow: "yellow",
    desc: "Privacy-aware tree-surrogate feature attribution with differential-noise style perturbation.",
  },
];

export default function Explainability() {
  const [experimentId, setExperimentId] = useState("");
  const [method, setMethod] = useState("gradient");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function runExplainability() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      if (!experimentId.trim()) {
        throw new Error("Please enter an experiment ID.");
      }

      if (
  method !== "gradient" &&
  method !== "shap" &&
  method !== "lime" &&
  method !== "kernelshap" &&
  method !== "dp-treeshap" &&
  method !== "cohort"
) {
  throw new Error("Selected explainability method is not supported.");
}

      const res = await api.post("/api/xai/run/", {
        experiment_id: experimentId.trim(),
        method,
      });

      setResult(res.data);
    } catch (e) {
      setError(
        e?.response?.data?.error ||
          e?.message ||
          "Failed to run explainability."
      );
    } finally {
      setLoading(false);
    }
  }

  const topFeatures = Array.isArray(result?.top_features)
    ? result.top_features
    : [];
  const cohorts = Array.isArray(result?.cohorts) ? result.cohorts : [];
  const maxVal =
    topFeatures.length > 0
      ? Math.max(...topFeatures.map((item) => Number(item[1]) || 0))
      : 1;

  return (
    <div className="xaiRoot">
      <div className="xaiGlow xaiGlowA" />
      <div className="xaiGlow xaiGlowB" />

      <div className="xaiCard">
        <section className="xaiHero">
          <div className="heroLeft">
            <div className="xaiBadge">Explainable Intelligence Layer</div>
            <h1>
              Privacy-Preserving
              <span className="xaiAccent"> Explainability</span>
            </h1>
            <p>
              This module is now connected to real experiment IDs. Enter an
              experiment ID, choose an explainability method, and run
              post-hoc analysis on the saved trained model.
            </p>

            <div className="heroMiniGrid">
              <div className="heroMiniCard">
                <span>Current Live Mode</span>
                <strong>Multi-Method XAI</strong>
              </div>
              <div className="heroMiniCard">
                <span>Input</span>
                <strong>Experiment ID</strong>
              </div>
              <div className="heroMiniCard">
                <span>Pipeline</span>
                <strong>Saved Model → XAI</strong>
              </div>
            </div>
          </div>

          <div className="heroRight">
            <div className="signalPanel">
              <div className="signalHead">
                <h3>Experiment-Linked XAI Flow</h3>
                <span>live backend</span>
              </div>

              <div className="signalSteps">
                <div className="signalStep active">
                  <div className="signalDot" />
                  <div>
                    <strong>Enter Experiment ID</strong>
                    <p>Load the saved trained model for a completed experiment.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Select Explanation Method</strong>
                    <p>Choose how the trained IDS will be interpreted.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Run Analysis</strong>
                    <p>Compute real feature attribution tied to that experiment.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Inspect Returned Signals</strong>
                    <p>Review top features and interpretation results.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="sectionTitle">Run Explainability</div>

          <div className="runBox">
            <div className="runGrid">
              <label className="runField">
                <span>Experiment ID</span>
                <input
                  type="text"
                  value={experimentId}
                  onChange={(e) => setExperimentId(e.target.value)}
                  placeholder="Enter experiment UUID"
                />
              </label>

              <label className="runField">
                <span>Method</span>
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="gradient">Gradient Attribution</option>
                  <option value="shap">DP-SHAP</option>
                  <option value="lime">LIME</option>
                  <option value="kernelshap">DP-KernelSHAP</option>
                  <option value="cohort">Cohort Explainability</option>
                  <option value="dp-treeshap">DP-TreeSHAP</option>
                </select>
              </label>
            </div>

            <div className="runActions">
              <button
                className="runBtn"
                onClick={runExplainability}
                disabled={loading}
              >
                {loading ? "Running..." : "Run Explainability"}
              </button>
            </div>

            {error && <div className="errBox">{error}</div>}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Explainability Engines</div>
          <div className="methodGrid">
            {methods.map((m) => (
              <div key={m.key} className={`methodCard ${m.glow}`}>
                <div className="methodTop">
                  <h3>{m.title}</h3>
                  <span>{m.tag}</span>
                </div>
                <p>{m.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {result && (
          <>
            <section>
              <div className="sectionTitle">Experiment Summary</div>
              <div className="summaryGrid">
                <div className="summaryCard">
                  <span>Experiment ID</span>
                  <strong>{result?.experiment_id || "—"}</strong>
                </div>
                <div className="summaryCard">
                  <span>Mode</span>
                  <strong>{result?.mode || "—"}</strong>
                </div>
                <div className="summaryCard">
                  <span>Method</span>
                  <strong>{result?.method || "—"}</strong>
                </div>
                <div className="summaryCard">
                  <span>Sample Count</span>
                  <strong>{result?.sample_count ?? "—"}</strong>
                </div>
              </div>
            </section>

            <section>
  <div className="sectionTitle">
    {result?.method === "cohort" ? "Cohort Distribution" : "Top Feature Attribution"}
  </div>

  <div className="row2">
    <div className="panel">
      <div className="chartTitle">
        <h3>
          {result?.method === "cohort"
            ? "Privacy-Preserved Cohorts"
            : "Top Contributing Features"}
        </h3>
        <span className="badge">live result</span>
      </div>

      {result?.method === "cohort" ? (
        <div className="barList">
          {cohorts.map((item) => {
            const width =
              result?.sample_count > 0
                ? (item.count / result.sample_count) * 100
                : 0;

          return (
          <div key={item.cluster} className="barRow">
            <div className="barLabel">{`Cluster ${item.cluster}`}</div>
            <div className="barTrack">
              <div
                className="barFill cohortFill"
                style={{ width: `${width}%` }}
        />
      </div>
      <div className="barValue">
        {item.count}
        <span style={{ opacity: 0.65, marginLeft: 6 }}>
          ({width.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
})}
        </div>
      ) : (
        <div className="barList">
          {topFeatures.map(([name, value]) => {
            const safeValue = Number(value) || 0;
            const width = maxVal > 0 ? (Math.abs(safeValue) / maxVal) * 100 : 0;

            return (
              <div key={name} className="barRow">
                <div className="barLabel">{name}</div>
                <div className="barTrack">
                  <div
                    className={`barFill ${safeValue >= 0 ? "positiveFill" : "negativeFill"}`}
                    style={{ width: `${width}%` ,

                      background:
                        result?.method === "lime" || result?.method === "kernelshap"
                          ? safeValue >= 0
                            ? "linear-gradient(90deg, #2adfc5, #7cf7e3)"
                            : "linear-gradient(90deg, #ff6a88, #ff8fb1)"
                          : undefined,
                    }}
                  />
                </div>
                <div className="barValue">{safeValue.toFixed(4)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>

    <div className="panel">
      <div className="chartTitle">
        <h3>Interpretation</h3>
        <span className="badge">analyst view</span>
      </div>

      <div className="noteBox">
        <p>
          These are the most influential input signals for the selected
          experiment using the <strong>{result?.method}</strong> explainability
          method.
        </p>

        {result?.method === "gradient" && (
          <p style={{ marginTop: 12 }}>
            Gradient attribution measures how sensitive the model output is
            to small changes in each input feature.
          </p>
        )}

        {result?.method === "shap" && (
          <p style={{ marginTop: 12 }}>
            SHAP values estimate each feature's contribution to the prediction
            based on Shapley values from cooperative game theory.
          </p>
        )}

        {result?.method === "lime" && (
          <p style={{ marginTop: 12 }}>
            LIME builds a local surrogate model around the selected instance
            to explain which features most influenced the prediction.
            Positive values increase the predicted class confidence, while
            negative values reduce it.
          </p>
        )}

        {result?.method === "kernelshap" && (
          <p style={{ marginTop: 12 }}>
            DP-KernelSHAP uses a surrogate Ridge model fitted on the selected
            experiment's predictions to estimate globally important features.
          </p>
        )}
        {result?.method === "dp-treeshap" && (
  <p style={{ marginTop: 12 }}>
    DP-TreeSHAP uses a shallow decision-tree surrogate trained on the
    experiment model predictions, then applies privacy-aware perturbation
    to the tree feature importance scores. This provides an interpretable
    tree-style approximation of model behavior under privacy constraints.
  </p>
)}

        {result?.method === "cohort" && (
          <p style={{ marginTop: 12 }}>
            Cohort Explainability groups traffic samples into privacy-preserved
            clusters. This reveals hidden behavioral groups in the experiment
            data, such as similar traffic patterns or attack-like cohorts.
          </p>
        )}

        
      </div>
    </div>
  </div>
</section>
<section>
  <div className="sectionTitle">Interpretation</div>
  <div className="panel">
    <div className="chartTitle">
      <h3>What the System Predicts in Simple Terms</h3>
      <span className="badge">plain language</span>
    </div>

    <div className="noteBox">
      <p>{result?.interpretation || "No interpretation available yet."}</p>
    </div>
  </div>
</section>
          </>
        )}

        
      </div>
    </div>
  );
}