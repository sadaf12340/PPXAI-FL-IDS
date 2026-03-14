import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import "./Result.css";

export default function Result() {
  const { experimentId } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    async function fetchExperiment() {
      setLoading(true);
      setErr("");

      const pathsToTry = [
        `/api/ppxai/experiment/${experimentId}/`,
        `/api/experiments/${experimentId}/`,
      ];

      for (const path of pathsToTry) {
        try {
          const res = await api.get(path);
          if (!alive) return;
          setData(res.data);
          setLoading(false);
          return;
        } catch (e) {
          // try next
        }
      }

      if (!alive) return;
      setErr("Could not load experiment result.");
      setLoading(false);
    }

    if (experimentId) fetchExperiment();
    return () => {
      alive = false;
    };
  }, [experimentId]);

  const mode = data?.mode ?? "—";
  const rounds = data?.rounds ?? "—";
  const clients = data?.clients ?? "—";
  const sampleFraction = data?.sample_fraction ?? "—";

  const test = data?.test_metrics || {};
  const history = data?.history || {};
  const dpAccounting = data?.dp_accounting || {};

  const accPts = useMemo(() => toSeries(history?.accuracy), [history]);
  const f1Pts = useMemo(() => toSeries(history?.f1), [history]);
  const epsPts = useMemo(() => toSeries(history?.epsilon), [history]);
  const rtPts = useMemo(() => toSeries(history?.round_time), [history]);
  const hePts = useMemo(() => toSeries(history?.he_time), [history]);

  const lastEps = lastValid(history?.epsilon);
  const lastRoundTime = lastValid(history?.round_time);
  const lastHeTime = lastValid(history?.he_time);

  const heUsedArr = Array.isArray(history?.he_used) ? history.he_used : [];
  const heActive = heUsedArr.includes(true);
  const heCostRatio =
  lastHeTime !== null && lastRoundTime !== null && lastRoundTime > 0
    ? (lastHeTime / lastRoundTime) * 100
    : null;


  return (
    <div className="resultRoot">
      <div className="resultCard">
        <h1 className="resultTitle">Result</h1>
        <div className="resultSub">Experiment ID: {experimentId}</div>

        {loading && <div className="resultSub" style={{ marginTop: 10 }}>Loading…</div>}
        {err && <div className="errBox">{err}</div>}

        {!loading && !err && (
          <>
            <div className="grid4">
              <KPI label="Mode" value={String(mode)} />
              <KPI label="Rounds" value={String(rounds)} />
              <KPI label="Clients" value={String(clients)} />
              <KPI label="Sample Fraction" value={String(sampleFraction)} />
            </div>

            <div className="sectionTitle">Test Metrics</div>
            <div className="grid4">
              <KPI label="Accuracy" value={fmt(test?.accuracy)} />
              <KPI label="F1" value={fmt(test?.f1)} />
              <KPI label="ROC-AUC" value={fmt(test?.roc_auc)} />
              <KPI label="PR-AUC" value={fmt(test?.pr_auc)} />
            </div>

            <div className="sectionTitle">Privacy & Runtime</div>
<div className="grid5">
  <KPI label="ε Spent" value={fmt(lastEps)} />
  <KPI label="Round Time" value={fmtSec(lastRoundTime)} />
  <KPI label="HE Time" value={fmtSec(lastHeTime)} />
  <KPI label="HE Cost Ratio" value={heCostRatio !== null ? `${heCostRatio.toFixed(2)}%` : "—"} />
  <KPI
    label="Aggregation Status"
    value={
      mode === "ppxai"
        ? heActive
          ? "HE Active"
          : "HE Fallback"
        : "Plain Avg"
    }
  />
</div>

<div className="sectionTitle">DP Privacy Accounting</div>

<div className="dpGrid">
  <div className="dpCard">
    <span>ε Train</span>
    <strong>
      {dpAccounting?.epsilon_train !== undefined
        ? Number(dpAccounting.epsilon_train).toFixed(4)
        : "—"}
    </strong>
  </div>

  <div className="dpCard">
    <span>ε Explain</span>
    <strong>
      {dpAccounting?.epsilon_explain !== undefined
        ? Number(dpAccounting.epsilon_explain).toFixed(4)
        : "—"}
    </strong>
  </div>

  <div className="dpCard">
    <span>δ</span>
    <strong>
      {dpAccounting?.delta !== undefined
        ? String(dpAccounting.delta)
        : "—"}
    </strong>
  </div>

  <div className="dpCard highlightDp">
    <span>ε Total</span>
    <strong>
      {dpAccounting?.epsilon_total !== undefined
        ? Number(dpAccounting.epsilon_total).toFixed(4)
        : "—"}
    </strong>
  </div>
</div>

{Array.isArray(dpAccounting?.summary) && dpAccounting.summary.length > 0 && (
  <div className="dpSummaryBox">
    <div className="chartTitle">
      <h3>Composition Summary</h3>
      <span className="badge">privacy budget</span>
    </div>

    <div className="dpSummaryTable">
      {dpAccounting.summary.map((row, idx) => (
        <div key={idx} className="dpSummaryRow">
          <div>{row.phase || "—"}</div>
          <div>
            ε: {row.epsilon !== undefined ? Number(row.epsilon).toFixed(4) : "—"}
          </div>
          <div>
            δ: {row.delta !== undefined ? String(row.delta) : "—"}
          </div>
          <div>{row.mechanism || "—"}</div>
        </div>
      ))}
    </div>
  </div>
)}
            
            <div className="sectionTitle">Privacy–Utility Trade-off</div>
<div className="row2">
  <div className="panel">
    <div className="chartTitle">
      <h3>Trade-off Summary</h3>
      <span className="badge">research view</span>
    </div>

    <div className="noteBox">
      <p><strong>Utility</strong></p>
<p>Accuracy: {fmt(test?.accuracy)}</p>
<p>F1: {fmt(test?.f1)}</p>
<p>ROC-AUC: {fmt(test?.roc_auc)}</p>
<p>PR-AUC: {fmt(test?.pr_auc)}</p>

<br/>

<p><strong>Privacy</strong></p>
<p>ε Spent: {fmt(lastEps)}</p>
<p>Round Time: {fmtSec(lastRoundTime)}</p>
    </div>
  </div>

  <div className="panel">
    <div className="chartTitle">
      <h3>Interpretation</h3>
      <span className="badge">privacy vs utility</span>
    </div>

    <div className="noteBox">
      {mode === "baseline" && (
        <p>
          Baseline gives the strongest raw utility, but it does not provide
          differential privacy or encrypted aggregation.
        </p>
      )}

      {mode === "dp" && (
        <p>
          DP mode adds formal privacy protection through noise and gradient clipping,
          which usually reduces accuracy and F1 while increasing runtime.
        </p>
      )}

      {mode === "ppxai" && (
        <p>
          PPXAI combines differential privacy with homomorphic secure aggregation.
          This protects both local training and model aggregation, usually with
          extra runtime and communication cost.
        </p>
      )}
    </div>
  </div>
</div>

<div className="sectionTitle">Communication Overhead Analysis</div>
<div className="row2">
  <div className="panel">
    <div className="chartTitle">
      <h3>Communication Summary</h3>
      <span className="badge">estimated</span>
    </div>

    <div className="noteBox">
      <p><strong>Clients:</strong> {clients}</p>
      <p><strong>Rounds:</strong> {rounds}</p>
      <p><strong>Aggregation:</strong> {
        mode === "ppxai" ? "Encrypted Aggregation" : "Plain Aggregation"
      }</p>
      <p><strong>Estimated Communication Cost:</strong> {
        mode === "baseline"
          ? "Low (plain model updates)"
          : mode === "dp"
          ? "Medium (DP training overhead)"
          : "High (encrypted aggregation)"
      }</p>
    </div>
  </div>

  <div className="panel">
    <div className="chartTitle">
      <h3>Overhead Interpretation</h3>
      <span className="badge">system view</span>
    </div>

    <div className="noteBox">
      {mode === "baseline" && (
        <p>
          Baseline federated learning exchanges plain model updates, so communication
          overhead remains lowest.
        </p>
      )}

      {mode === "dp" && (
        <p>
          DP mainly increases local computation cost, while communication stays
          close to standard federated exchange.
        </p>
      )}

      {mode === "ppxai" && (
        <p>
          PPXAI adds encrypted secure aggregation, which increases aggregation and
          communication overhead compared with baseline and DP-only modes.
        </p>
      )}
    </div>
  </div>
</div>

            <div className="sectionTitle">Training Curves</div>
            <div className="row2">
              <Panel title="Accuracy vs Round" badge={`${accPts.length} pts`}>
                <MiniLineChart points={accPts} />
              </Panel>

              <Panel title="F1 vs Round" badge={`${f1Pts.length} pts`}>
                <MiniLineChart points={f1Pts} />
              </Panel>
            </div>

            {(mode === "dp" || mode === "ppxai") && (
              <>
                <div className="sectionTitle">Privacy</div>
                <div className="row2">
                  <Panel title="ε (spent) vs Round" badge="DP / PPXAI">
                    <MiniLineChart points={epsPts} />
                  </Panel>

                  <Panel title="Round Time vs Round" badge="seconds">
                    <MiniLineChart points={rtPts} />
                  </Panel>
                </div>
              </>
            )}

            {mode === "ppxai" && (
              <>
                <div className="sectionTitle">Secure Aggregation</div>
                <div className="row2">
                  <Panel title="HE Time vs Round" badge="seconds">
                    <MiniLineChart points={hePts} />
                  </Panel>

                  <div className="panel">
                    <div className="chartTitle">
                      <h3>PPXAI Notes</h3>
                      <span className="badge">{heActive ? "Active" : "Fallback"}</span>
                    </div>

                    <div className="noteBox">
                      {heActive ? (
                        <p>
                          HE secure aggregation is active in this run. Client updates were aggregated
                          under encrypted processing.
                        </p>
                      ) : (
                        <p>
                          HE secure aggregation was attempted, but current model/update size exceeded
                          the CKKS limit for a single ciphertext. The system safely fell back to
                          plaintext averaging for stability.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                
              </>
            )}
            <div className="sectionTitle">Interpretation</div>
<div className="panel">
  <div className="chartTitle">
    <h3>What This Experiment Suggests</h3>
    <span className="badge">plain language</span>
  </div>

  <div className="noteBox">
    <p>{data?.interpretation || "No interpretation available yet."}</p>
  </div>
</div>
          </>
        )}
      </div>
    </div>
  );
}

function KPI({ label, value }) {
  return (
    <div className="kpi">
      <div className="kpiLabel">{label}</div>
      <div className="kpiValue">{value}</div>
    </div>
  );
}

function Panel({ title, badge, children }) {
  return (
    <div className="panel">
      <div className="chartTitle">
        <h3>{title}</h3>
        <span className="badge">{badge}</span>
      </div>
      {children}
    </div>
  );
}

function MiniLineChart({ points }) {
  const w = 760;
  const h = 220;
  const pad = 18;

  if (!points || points.length < 2) {
    return (
      <div style={{ marginTop: 12, opacity: 0.75 }}>
        Not enough data yet.
      </div>
    );
  }

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y).filter((v) => v !== null && v !== undefined);

  if (ys.length < 2) {
    return (
      <div style={{ marginTop: 12, opacity: 0.75 }}>
        Not enough valid values to draw this chart.
      </div>
    );
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const validPoints = points.filter((p) => p.y !== null && p.y !== undefined);

  const nx = (x) => pad + ((x - minX) / (maxX - minX || 1)) * (w - pad * 2);
  const ny = (y) => h - pad - ((y - minY) / (maxY - minY || 1)) * (h - pad * 2);

  const d = validPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${nx(p.x).toFixed(2)} ${ny(p.y).toFixed(2)}`)
    .join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ marginTop: 12 }}>
      <g opacity="0.35">
        {Array.from({ length: 6 }).map((_, i) => {
          const y = pad + (i * (h - pad * 2)) / 5;
          return <line key={i} x1={pad} x2={w - pad} y1={y} y2={y} stroke="white" strokeWidth="1" />;
        })}
      </g>

      <path d={d} fill="none" stroke="white" strokeWidth="2.2" opacity="0.95" />

      {validPoints.map((p, i) => (
        <circle key={i} cx={nx(p.x)} cy={ny(p.y)} r="3.2" fill="white" opacity="0.95" />
      ))}
    </svg>
  );
}

function toSeries(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i];
    if (typeof v === "number" && Number.isFinite(v)) {
      out.push({ x: i + 1, y: v });
    }
  }
  return out;
}

function lastValid(arr) {
  if (!Array.isArray(arr)) return null;
  for (let i = arr.length - 1; i >= 0; i--) {
    const v = arr[i];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}

function fmt(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return Number(x).toFixed(4);
}

function fmtSec(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return `${Number(x).toFixed(3)}s`;
}