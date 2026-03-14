import React, { useState } from "react";
import { api } from "../api";
import "./Calibration.css";

const metricCards = [
  {
    title: "ECE",
    value: "Lower is better",
    desc: "Expected Calibration Error measures the gap between predicted confidence and actual correctness.",
  },
  {
    title: "Brier Score",
    value: "Lower is better",
    desc: "Brier Score evaluates the quality of predicted probabilities across all classes.",
  },
  {
    title: "Confidence Alignment",
    value: "Trust Indicator",
    desc: "Calibration checks whether the IDS is overconfident, underconfident, or well aligned.",
  },
];

export default function Calibration() {
  const [experimentId, setExperimentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [isoResult, setIsoResult] = useState(null);
  const [isoLoading, setIsoLoading] = useState(false);
  
  async function runCalibration() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      if (!experimentId.trim()) {
        throw new Error("Please enter an experiment ID.");
      }

      const res = await api.post("/api/calibration/run/", {
        experiment_id: experimentId.trim(),
      });

      setResult(res.data);
    } catch (e) {
      setError(
        e?.response?.data?.error ||
          e?.message ||
          "Failed to run calibration."
      );
    } finally {
      setLoading(false);
    }
  }

  async function runIsotonicCalibration() {
  setIsoLoading(true);
  setError("");
  setIsoResult(null);

  try {
    if (!experimentId.trim()) {
      throw new Error("Please enter an experiment ID.");
    }

    const res = await api.post("/api/calibration/isotonic/", {
      experiment_id: experimentId.trim(),
    });

    setIsoResult(res.data);
  } catch (e) {
    setError(
      e?.response?.data?.error ||
        e?.message ||
        "Failed to run isotonic calibration."
    );
  } finally {
    setIsoLoading(false);
  }
}

  const bins = Array.isArray(result?.bin_stats) ? result.bin_stats : [];
  const classwise = Array.isArray(result?.classwise_reliability)
  ? result.classwise_reliability
  : [];

const classNames = result?.class_names || {};
const confidenceGap =
  result?.avg_accuracy !== undefined && result?.avg_confidence !== undefined
    ? Number(result.avg_accuracy) - Number(result.avg_confidence)
    : null;
  return (
    <div className="calRoot">
      <div className="calGlow calGlowA" />
      <div className="calGlow calGlowB" />

      <div className="calCard">
        <section className="calHero">
          <div className="calHeroLeft">
            <div className="calBadge">Trust Calibration Layer</div>
            <h1>
              Confidence
              <span className="calAccent"> Calibration</span>
            </h1>
            <p>
              This module is now connected to real experiment IDs. Enter an
              experiment ID to evaluate whether the IDS confidence scores are
              trustworthy, overconfident, or underconfident.
            </p>

            <div className="calMiniGrid">
              <div className="calMiniCard">
                <span>Live Backend</span>
                <strong>ECE + Brier</strong>
              </div>
              <div className="calMiniCard">
                <span>Input</span>
                <strong>Experiment ID</strong>
              </div>
              <div className="calMiniCard">
                <span>Output</span>
                <strong>Reliability Analysis</strong>
              </div>
            </div>
          </div>

          <div className="calHeroRight">
            <div className="signalPanel">
              <div className="signalHead">
                <h3>Calibration Workflow</h3>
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
                    <strong>Run Calibration</strong>
                    <p>Evaluate confidence vs correctness on a safe test subset.</p>
                  </div>
                </div>

                <div className="signalStep">
                  <div className="signalDot" />
                  <div>
                    <strong>Inspect Reliability</strong>
                    <p>Review ECE, Brier score, average confidence, and bin gaps.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="sectionTitle">Run Calibration</div>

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
  <button
    className="runBtn"
    onClick={runCalibration}
    disabled={loading}
  >
    {loading ? "Running..." : "Run Calibration"}
  </button>

  <button
    className="runBtn altBtn"
    onClick={runIsotonicCalibration}
    disabled={isoLoading}
  >
    {isoLoading ? "Running..." : "Run Isotonic Recalibration"}
  </button>
</div>

            {error && <div className="errBox">{error}</div>}
          </div>
        </section>

        <section>
          <div className="sectionTitle">Calibration Metrics</div>
          <div className="metricGrid">
            {metricCards.map((m) => (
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
                  <span>Calibration State</span>
                  <strong>
                    {result?.ece !== undefined && result?.ece < 0.1
                      ? "Reasonably Calibrated"
                      : "Needs Attention"}
                  </strong>
                </div>
              </div>
            </section>

            <section>
              <div className="sectionTitle">Calibration KPIs</div>
              <div className="kpiGrid">
                <div className="kpiCard">
                  <span>ECE</span>
                  <strong>{fmt(result?.ece)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Brier Score</span>
                  <strong>{fmt(result?.brier)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Avg Confidence</span>
                  <strong>{fmt(result?.avg_confidence)}</strong>
                </div>
                <div className="kpiCard">
                  <span>Avg Accuracy</span>
                  <strong>{fmt(result?.avg_accuracy)}</strong>
                </div>
                <div className="kpiCard">
  <span>Confidence Gap</span>
  <strong>{confidenceGap === null ? "—" : confidenceGap.toFixed(4)}</strong>
</div>
              </div>
            </section>

            <section>
  <div className="sectionTitle">Reliability Analysis</div>

  <div className="row2">
    <div className="panel">
      <div className="chartTitle">
        <h3>Reliability Diagram</h3>
        <span className="badge">research view</span>
      </div>

      <ReliabilityDiagram bins={bins} />
    </div>

    <div className="panel">
      <div className="chartTitle">
        <h3>Interpretation</h3>
        <span className="badge">analyst view</span>
      </div>

      <div className="noteBox">
        <p>
          Calibration compares how confident the IDS is against how often it is
          actually correct. A well-calibrated model keeps confidence and observed
          accuracy closely aligned.
        </p>

        <p style={{ marginTop: 12 }}>
          <strong>ECE:</strong> {fmt(result?.ece)} — lower values indicate better
          confidence reliability.
        </p>

        <p style={{ marginTop: 12 }}>
          <strong>Brier Score:</strong> {fmt(result?.brier)} — lower values indicate
          better probability quality.
        </p>

        <p style={{ marginTop: 12 }}>
          <strong>Confidence Gap:</strong>{" "}
          {confidenceGap === null ? "—" : confidenceGap.toFixed(4)}
        </p>

        <p style={{ marginTop: 12 }}>
          {Number(result?.avg_confidence) > Number(result?.avg_accuracy)
            ? "This model appears overconfident on average."
            : Number(result?.avg_confidence) < Number(result?.avg_accuracy)
            ? "This model appears underconfident on average."
            : "This model appears closely aligned on average."}
        </p>
      </div>
    </div>
  </div>

  <div className="panel" style={{ marginTop: 16 }}>
    <div className="chartTitle">
      <h3>Confidence vs Accuracy by Bin</h3>
      <span className="badge">live result</span>
    </div>

    <div className="binTable">
      {bins.map((b) => {
        const conf = Number.isFinite(Number(b.avg_confidence))
          ? Number(b.avg_confidence)
          : null;
        const acc = Number.isFinite(Number(b.accuracy))
          ? Number(b.accuracy)
          : null;

        return (
          <div key={b.bin} className="binRow">
            <div className="binLabel">
              {b.left.toFixed(1)}–{b.right.toFixed(1)}
            </div>

            {b.count === 0 ? (
              <div className="binEmpty">No samples</div>
            ) : (
              <div className="binBars">
                <div className="binItem">
                  <span>Conf</span>
                  <div className="binTrack">
                    <div
                      className="binFill confFill"
                      style={{ width: `${(conf || 0) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="binItem">
                  <span>Acc</span>
                  <div className="binTrack">
                    <div
                      className="binFill accFill"
                      style={{ width: `${(acc || 0) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="binMeta">
              <div>{b.count} samples</div>
              {b.gap !== null && <div>gap {Number(b.gap).toFixed(4)}</div>}
            </div>
          </div>
        );
      })}
    </div>
  </div>
</section>
            {classwise.length > 0 && (
<section>
  <div className="sectionTitle">Class-wise Reliability</div>

  <div className="classGrid">
    {classwise.map((cls) => (
      <div key={cls.class_id} className="panel">

        <div className="chartTitle">
          <h3>{classNames[String(cls.class_id)] || `Class ${cls.class_id}`}</h3>
          <span className="badge">{cls.count} samples</span>
        </div>

        <div className="binTable">
          {cls.bins.map((b) => {

            const conf = Number.isFinite(Number(b.avg_confidence))
              ? Number(b.avg_confidence)
              : null;

            const frac = Number.isFinite(Number(b.fraction_positive))
              ? Number(b.fraction_positive)
              : null;

            return (
              <div key={b.bin} className="binRow">

                <div className="binLabel">
                  {b.left.toFixed(1)}–{b.right.toFixed(1)}
                </div>

                {b.count === 0 ? (
                  <div className="binEmpty">No samples</div>
                ) : (
                  <div className="binBars">

                    <div className="binItem">
                      <span>Conf</span>
                      <div className="binTrack">
                        <div
                          className="binFill confFill"
                          style={{ width: `${(conf || 0) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="binItem">
                      <span>Pos</span>
                      <div className="binTrack">
                        <div
                          className="binFill accFill"
                          style={{ width: `${(frac || 0) * 100}%` }}
                        />
                      </div>
                    </div>

                  </div>
                )}

                <div className="binMeta">
                  <div>{b.count} samples</div>
                  {b.gap !== null && (
                    <div>gap {Number(b.gap).toFixed(4)}</div>
                  )}
                </div>

              </div>
            );
          })}
        </div>

      </div>
    ))}
  </div>
</section>

)}
<section>
  <div className="sectionTitle">Interpretation</div>
  <div className="panel">
    <div className="chartTitle">
      <h3>What the Calibration Result Means</h3>
      <span className="badge">plain language</span>
    </div>

    <div className="noteBox">
      <p>{result?.interpretation || "No interpretation available yet."}</p>
    </div>
  </div>
</section>
          </>
        )}
        {isoResult && (
  <>
    <section>
      <div className="sectionTitle">Isotonic Recalibration Summary</div>

      <div className="summaryGrid">
        <div className="summaryCard">
          <span>Experiment ID</span>
          <strong>{isoResult?.experiment_id || "—"}</strong>
        </div>
        <div className="summaryCard">
          <span>Mode</span>
          <strong>{isoResult?.mode || "—"}</strong>
        </div>
        <div className="summaryCard">
          <span>Sample Count</span>
          <strong>{isoResult?.sample_count ?? "—"}</strong>
        </div>
        <div className="summaryCard">
          <span>Calibration Upgrade</span>
          <strong>Isotonic Applied</strong>
        </div>
      </div>
    </section>

    <section>
      <div className="sectionTitle">Before vs After Metrics</div>
      <div className="kpiGrid">
        <div className="kpiCard">
          <span>Before ECE</span>
          <strong>{fmt(isoResult?.before?.ece)}</strong>
        </div>
        <div className="kpiCard">
          <span>After ECE</span>
          <strong>{fmt(isoResult?.after?.ece)}</strong>
        </div>
        <div className="kpiCard">
          <span>Before Brier</span>
          <strong>{fmt(isoResult?.before?.brier)}</strong>
        </div>
        <div className="kpiCard">
          <span>After Brier</span>
          <strong>{fmt(isoResult?.after?.brier)}</strong>
        </div>
        <div className="kpiCard">
          <span>ECE Gain</span>
          <strong>{fmt(isoResult?.improvement?.ece_gain)}</strong>
        </div>
      </div>

      <div className="kpiGrid" style={{ marginTop: 16 }}>
        <div className="kpiCard">
          <span>Brier Gain</span>
          <strong>{fmt(isoResult?.improvement?.brier_gain)}</strong>
        </div>
        <div className="kpiCard">
          <span>Before Avg Conf</span>
          <strong>{fmt(isoResult?.before?.avg_confidence)}</strong>
        </div>
        <div className="kpiCard">
          <span>After Avg Conf</span>
          <strong>{fmt(isoResult?.after?.avg_confidence)}</strong>
        </div>
        <div className="kpiCard">
          <span>Before Avg Acc</span>
          <strong>{fmt(isoResult?.before?.avg_accuracy)}</strong>
        </div>
        <div className="kpiCard">
          <span>After Avg Acc</span>
          <strong>{fmt(isoResult?.after?.avg_accuracy)}</strong>
        </div>
      </div>
    </section>

    <section>
      <div className="sectionTitle">Before vs After Reliability</div>
      <div className="row2">
        <div className="panel">
          <div className="chartTitle">
            <h3>Before Isotonic</h3>
            <span className="badge">raw calibration</span>
          </div>
          <ReliabilityDiagram bins={isoResult?.before?.bin_stats || []} />
        </div>

        <div className="panel">
          <div className="chartTitle">
            <h3>After Isotonic</h3>
            <span className="badge">recalibrated</span>
          </div>
          <ReliabilityDiagram bins={isoResult?.after?.bin_stats || []} />
        </div>
      </div>
    </section>

    <section>
      <div className="sectionTitle">Isotonic Interpretation</div>
      <div className="row2">
        <div className="panel">
          <div className="chartTitle">
            <h3>Calibration Gain</h3>
            <span className="badge">analyst view</span>
          </div>

          <div className="noteBox">
            <p>
              Isotonic recalibration adjusts predicted probabilities after training
              to improve trustworthiness without retraining the model itself.
            </p>

            <p style={{ marginTop: 12 }}>
              <strong>ECE improvement:</strong> {fmt(isoResult?.improvement?.ece_gain)}
            </p>

            <p style={{ marginTop: 12 }}>
              <strong>Brier improvement:</strong> {fmt(isoResult?.improvement?.brier_gain)}
            </p>

            <p style={{ marginTop: 12 }}>
              {Number(isoResult?.improvement?.ece_gain) > 0
                ? "Probability reliability improved after isotonic calibration."
                : "ECE did not improve in this run."}
            </p>
          </div>
        </div>

        <div className="panel">
          <div className="chartTitle">
            <h3>Research Note</h3>
            <span className="badge">journal-ready</span>
          </div>

          <div className="noteBox">
            <p>
              This section aligns with post-hoc calibration analysis in research
              workflows: compare the original model’s confidence reliability against
              isotonic-recalibrated probabilities on the same evaluation set.
            </p>
          </div>
        </div>
      </div>
    </section>
    <section>
  <div className="sectionTitle">Interpretation</div>
  <div className="panel">
    <div className="chartTitle">
      <h3>What the Recalibrated Result Means</h3>
      <span className="badge">plain language</span>
    </div>

    <div className="noteBox">
      <p>{isoResult?.interpretation || "No interpretation available yet."}</p>
    </div>
  </div>
</section>
  </>
)}

        
      </div>
    </div>
  );
}
function ReliabilityDiagram({ bins }) {
  const w = 420;
  const h = 280;
  const pad = 34;

  const valid = Array.isArray(bins)
    ? bins.filter(
        (b) =>
          b &&
          b.avg_confidence !== null &&
          b.avg_confidence !== undefined &&
          b.accuracy !== null &&
          b.accuracy !== undefined
      )
    : [];

  if (valid.length < 2) {
    return (
      <div style={{ marginTop: 12, opacity: 0.75 }}>
        Not enough valid bin data to draw reliability diagram.
      </div>
    );
  }

  const nx = (x) => pad + x * (w - pad * 2);
  const ny = (y) => h - pad - y * (h - pad * 2);

  const linePath = valid
    .map((b, i) => {
      const x = nx(Number(b.avg_confidence));
      const y = ny(Number(b.accuracy));
      return `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ marginTop: 12 }}>
      {/* grid */}
      <g opacity="0.18">
        {Array.from({ length: 6 }).map((_, i) => {
          const x = pad + (i * (w - pad * 2)) / 5;
          const y = pad + (i * (h - pad * 2)) / 5;

          return (
            <g key={i}>
              <line x1={x} x2={x} y1={pad} y2={h - pad} stroke="white" strokeWidth="1" />
              <line x1={pad} x2={w - pad} y1={y} y2={y} stroke="white" strokeWidth="1" />
            </g>
          );
        })}
      </g>

      {/* perfect calibration line */}
      <line
        x1={nx(0)}
        y1={ny(0)}
        x2={nx(1)}
        y2={ny(1)}
        stroke="white"
        strokeDasharray="6 6"
        strokeWidth="1.5"
        opacity="0.45"
      />

      {/* model reliability line */}
      <path
        d={linePath}
        fill="none"
        stroke="url(#relGrad)"
        strokeWidth="2.5"
      />

      {/* points */}
      {valid.map((b, i) => (
        <circle
          key={i}
          cx={nx(Number(b.avg_confidence))}
          cy={ny(Number(b.accuracy))}
          r="4"
          fill="white"
          opacity="0.95"
        />
      ))}

      {/* axes */}
      <line x1={pad} x2={pad} y1={pad} y2={h - pad} stroke="white" strokeWidth="1.2" opacity="0.7" />
      <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} stroke="white" strokeWidth="1.2" opacity="0.7" />

      {/* labels */}
      <text x={w / 2} y={h - 8} textAnchor="middle" fill="white" fontSize="11" opacity="0.8">
        Mean Predicted Confidence
      </text>

      <text
        x={14}
        y={h / 2}
        textAnchor="middle"
        fill="white"
        fontSize="11"
        opacity="0.8"
        transform={`rotate(-90 14 ${h / 2})`}
      >
        Observed Accuracy
      </text>

      {/* ticks */}
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
        <g key={t}>
          <text
            x={nx(t)}
            y={h - pad + 16}
            textAnchor="middle"
            fill="white"
            fontSize="10"
            opacity="0.7"
          >
            {t.toFixed(1)}
          </text>
          <text
            x={pad - 10}
            y={ny(t) + 4}
            textAnchor="end"
            fill="white"
            fontSize="10"
            opacity="0.7"
          >
            {t.toFixed(1)}
          </text>
        </g>
      ))}

      <defs>
        <linearGradient id="relGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ff8acb" />
          <stop offset="100%" stopColor="#69c8ff" />
        </linearGradient>
      </defs>
    </svg>
  );
}
function fmt(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return Number(x).toFixed(4);
}
