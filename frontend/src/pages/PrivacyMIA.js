import React, { useState } from "react";
import { api } from "../api";
import "./PrivacyMIA.css";

const attackCards = [
  {
    title: "Attack Accuracy",
    value: "Closer to 0.50 is safer",
    desc: "Measures how often the attacker correctly distinguishes member from non-member samples.",
  },
  {
    title: "Attack AUC",
    value: "Closer to 0.50 is safer",
    desc: "AUC captures how separable the member and non-member confidence distributions are.",
  },
  {
    title: "Leakage Score",
    value: "Lower is better",
    desc: "Absolute gap between average member confidence and non-member confidence.",
  },
];

export default function PrivacyAttack() {
  const [experimentId, setExperimentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  
  async function runAttack() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      if (!experimentId.trim()) {
        throw new Error("Please enter an experiment ID.");
      }

      const res = await api.post("/api/privacy-attack/run/", {
        experiment_id: experimentId.trim(),
      });

      setResult(res.data);
    } catch (e) {
      setError(
        e?.response?.data?.error ||
          e?.message ||
          "Failed to run privacy attack."
      );
    } finally {
      setLoading(false);
    }
  }

  const memberScores = Array.isArray(result?.member_scores) ? result.member_scores : [];
  const nonmemberScores = Array.isArray(result?.nonmember_scores) ? result.nonmember_scores : [];

  const memberHist = buildHistogram(memberScores, 12);
  const nonmemberHist = buildHistogram(nonmemberScores, 12);

  return (
    <div className="miaRoot">
      <div className="miaGlow miaGlowA" />
      <div className="miaGlow miaGlowB" />

      <div className="miaCard">
        <section className="miaHero">
          <div className="miaHeroLeft">
            <div className="miaBadge">Privacy Leakage Assessment</div>
            <h1>
              Membership Inference
              <span className="miaAccent"> Attack</span>
            </h1>
            <p>
              This module evaluates whether an attacker can infer if a traffic sample
              was part of the model’s training set. Lower attack performance means
              stronger privacy protection.
            </p>

            <div className="miaMiniGrid">
              <div className="miaMiniCard">
                <span>Live Backend</span>
                <strong>Confidence-based MIA</strong>
              </div>
              <div className="miaMiniCard">
                <span>Input</span>
                <strong>Experiment ID</strong>
              </div>
              <div className="miaMiniCard">
                <span>Output</span>
                <strong>Leakage Metrics</strong>
              </div>
            </div>
          </div>

          <div className="miaHeroRight">
            <div className="signalPanel">
              <div className="signalHead">
                <h3>Privacy Attack Workflow</h3>
                <span>live backend</span>
              </div>

              <div className="signalSteps">
                <div className="signalStep active">
                  <div className="signalDot" />
                  <div>
                    <strong>Load Experiment</strong>
                    <p>Use the saved model from a completed experiment.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Build Member vs Non-member Sets</strong>
                    <p>Compare train-like and unseen samples.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Compute Attack Scores</strong>
                    <p>Use output confidence as the attacker signal.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Estimate Leakage</strong>
                    <p>Return attack accuracy, AUC, and leakage score.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="sectionTitle">Run Privacy Attack</div>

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
            </div>

            <div className="runActions">
              <button className="runBtn" onClick={runAttack} disabled={loading}>
                {loading ? "Running..." : "Run Privacy Attack"}
              </button>
            </div>

            {error && <div className="errBox">{error}</div>}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Privacy Attack Metrics</div>
          <div className="metricGrid">
            {attackCards.map((m) => (
              <div key={m.title} className="metricCard">
                <div className="metricTop">
                  <h3>{m.title}</h3>
                  <span>{m.value}</span>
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
                  <span>Sample Count</span>
                  <strong>{result?.sample_count ?? "—"}</strong>
                </div>
                <div className="summaryCard">
                  <span>Leakage State</span>
                  <strong>{attackState(result?.attack_auc)}</strong>
                </div>
              </div>
            </section>

            <section>
              <div className="sectionTitle">Attack KPIs</div>
              <div className="kpiGrid">
                <div className="kpiCard">
                  <span>Attack Accuracy</span>
                  <strong>{fmt(result?.attack_accuracy)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Attack AUC</span>
                  <strong>{fmt(result?.attack_auc)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Member Mean Confidence</span>
                  <strong>{fmt(result?.member_mean_confidence)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Non-member Mean Confidence</span>
                  <strong>{fmt(result?.nonmember_mean_confidence)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Leakage Score</span>
                  <strong>{fmt(result?.leakage_score)}</strong>
                </div>
              </div>
            </section>

            <section>
              <div className="sectionTitle">Score Distribution Analysis</div>
              <div className="row2">
                <div className="panel">
                  <div className="chartTitle">
                    <h3>Member vs Non-member Histogram</h3>
                    <span className="badge">attack view</span>
                  </div>
                  <HistogramCompare member={memberHist} nonmember={nonmemberHist} />
                </div>

                <div className="panel">
                  <div className="chartTitle">
                    <h3>Interpretation</h3>
                    <span className="badge">analyst view</span>
                  </div>

                  <div className="noteBox">
                    <p>
                      Membership inference attacks try to detect whether a sample
                      belonged to the model’s training set. If member scores are
                      consistently higher than non-member scores, privacy leakage exists.
                    </p>

                    <p style={{ marginTop: 12 }}>
                      <strong>Attack AUC:</strong> {fmt(result?.attack_auc)} — values
                      near 0.50 indicate weak attack success.
                    </p>

                    <p style={{ marginTop: 12 }}>
                      <strong>Leakage Score:</strong> {fmt(result?.leakage_score)} — lower
                      values suggest smaller separation between members and non-members.
                    </p>

                    <p style={{ marginTop: 12 }}>
                      {Number(result?.attack_auc) > 0.7
                        ? "This model shows strong privacy leakage."
                        : Number(result?.attack_auc) > 0.6
                        ? "This model shows moderate privacy leakage."
                        : Number(result?.attack_auc) > 0.52
                        ? "This model shows weak but detectable privacy leakage."
                        : "This model shows near-random attack behavior, suggesting stronger privacy resilience."}
                    </p>
                  </div>
                </div>
              </div>
            </section>
            <section>
  <div className="sectionTitle">Interpretation</div>
  <div className="panel">
    <div className="chartTitle">
      <h3>What the Privacy Result Means</h3>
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

function buildHistogram(values, bins = 12) {
  if (!Array.isArray(values) || values.length === 0) return [];
  const counts = new Array(bins).fill(0);

  for (const v of values) {
    const x = Math.max(0, Math.min(0.999999, Number(v) || 0));
    const idx = Math.floor(x * bins);
    counts[idx] += 1;
  }

  const maxCount = Math.max(...counts, 1);

  return counts.map((count, i) => ({
    bin: i,
    left: i / bins,
    right: (i + 1) / bins,
    count,
    height: count / maxCount,
  }));
}

function HistogramCompare({ member, nonmember }) {
  const w = 760;
  const h = 250;
  const pad = 24;

  if (!member.length || !nonmember.length) {
    return <div style={{ marginTop: 12, opacity: 0.75 }}>Not enough score data yet.</div>;
  }

  const bars = member.length;
  const slot = (w - pad * 2) / bars;
  const inner = slot * 0.7;
  const bw = inner / 2;

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ marginTop: 12 }}>
      <g opacity="0.18">
        {Array.from({ length: 6 }).map((_, i) => {
          const y = pad + (i * (h - pad * 2)) / 5;
          return <line key={i} x1={pad} x2={w - pad} y1={y} y2={y} stroke="white" strokeWidth="1" />;
        })}
      </g>

      {member.map((m, i) => {
        const n = nonmember[i];
        const x = pad + i * slot + (slot - inner) / 2;
        const memberH = m.height * (h - pad * 2);
        const nonH = n.height * (h - pad * 2);

        return (
          <g key={i}>
            <rect
              x={x}
              y={h - pad - memberH}
              width={bw}
              height={memberH}
              rx="3"
              fill="url(#memberGrad)"
            />
            <rect
              x={x + bw}
              y={h - pad - nonH}
              width={bw}
              height={nonH}
              rx="3"
              fill="url(#nonGrad)"
            />
          </g>
        );
      })}

      <defs>
        <linearGradient id="memberGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ff8acb" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
        <linearGradient id="nonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#78d4ff" />
          <stop offset="100%" stopColor="#60a5fa" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function attackState(auc) {
  const x = Number(auc);
  if (!Number.isFinite(x)) return "—";
  if (x > 0.7) return "High Leakage";
  if (x > 0.6) return "Moderate Leakage";
  if (x > 0.52) return "Weak Leakage";
  return "Near-Random Attack";
}

function fmt(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return Number(x).toFixed(4);
}