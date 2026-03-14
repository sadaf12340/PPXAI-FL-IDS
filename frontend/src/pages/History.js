import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import "./History.css";

export default function History() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function fetchHistory() {
      setLoading(true);
      setError("");

      try {
        const res = await api.get("/api/experiments/");
        if (!alive) return;
        setItems(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        if (!alive) return;
        setError(
          e?.response?.data?.detail ||
            e?.message ||
            "Failed to load experiment history."
        );
      } finally {
        if (alive) setLoading(false);
      }
    }

    fetchHistory();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="histRoot">
      <div className="histGlow histGlowA" />
      <div className="histGlow histGlowB" />

      <div className="histCard">
        <div className="histHeader">
          <div>
            <div className="histBadge">Unified Research Timeline</div>
            <h1>Experiment History</h1>
            <p>
              Every experiment is shown here as a combined research record,
              including training metrics, explainability, calibration, and
              privacy attack summaries.
            </p>
          </div>

          <div className="histTopStats">
            <div className="miniStat">
              <span>Total Experiments</span>
              <strong>{items.length}</strong>
            </div>
            <div className="miniStat">
              <span>Completed</span>
              <strong>{items.filter((x) => x.status === "completed").length}</strong>
            </div>
          </div>
        </div>

        {loading && <div className="loadingBox">Loading history…</div>}
        {error && <div className="errBox">{error}</div>}

        {!loading && !error && items.length === 0 && (
          <div className="emptyBox">No experiments found yet.</div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="histList">
            {items.map((exp) => {
              const test = exp?.test_metrics || {};
              const hist = exp?.history || {};
              const xai = exp?.xai_results || {};
              const cal = exp?.calibration_results || {};
              const mia = exp?.privacy_attack_results || {};

              const lastEps = lastValid(hist?.epsilon);
              const lastRoundTime = lastValid(hist?.round_time);
              const lastHeTime = lastValid(hist?.he_time);

              const xaiDone = !!xai?.status;
              const calDone = !!cal?.status;
              const miaDone = !!mia?.status;

              return (
                <div key={exp.id || exp.experiment_id} className="expBlock">
                  <div className="expBlockTop">
                    <div>
                      <div className="expId">
                        {exp.id || exp.experiment_id || "—"}
                      </div>
                      <div className="expMetaLine">
                        <span className={`modePill mode-${String(exp.mode || "").toLowerCase()}`}>
                          {String(exp.mode || "—").toUpperCase()}
                        </span>
                        <span>{fmtDate(exp.created_at)}</span>
                        <span>Status: {exp.status || "—"}</span>
                      </div>
                    </div>

                    <div className="expActions">
                      <button
                        className="ghostBtn"
                        onClick={() =>
                          navigate(`/result/${exp.id || exp.experiment_id}`)
                        }
                      >
                        Open Result
                      </button>
                    </div>
                  </div>

                  <div className="sectionLabel">Core Experiment</div>
                  <div className="grid5">
                    <KPI label="Accuracy" value={fmt(test?.accuracy)} />
                    <KPI label="F1" value={fmt(test?.f1)} />
                    <KPI label="ROC-AUC" value={fmt(test?.roc_auc)} />
                    <KPI label="PR-AUC" value={fmt(test?.pr_auc)} />
                    <KPI label="Runtime" value={fmtSec(exp?.runtime)} />
                  </div>

                  <div className="grid5" style={{ marginTop: 12 }}>
                    <KPI label="Rounds" value={fmtInt(exp?.rounds)} />
                    <KPI label="Clients" value={fmtInt(exp?.clients)} />
                    <KPI label="Sample Fraction" value={fmt(exp?.sample_fraction)} />
                    <KPI label="ε Spent" value={fmt(lastEps)} />
                    <KPI label="HE Time" value={fmtSec(lastHeTime)} />
                  </div>

                  <div className="sectionLabel">Linked Analysis</div>
                  <div className="analysisGrid">
                    <div className="analysisCard">
                      <div className="analysisHead">
                        <h3>Explainability</h3>
                        <span className={xaiDone ? "stateDone" : "stateIdle"}>
                          {xaiDone ? "Available" : "Not Run"}
                        </span>
                      </div>

                      <div className="analysisBody">
                        <InfoRow label="Last Method" value={xai?.last_method || "—"} />
                        <InfoRow label="Sample Count" value={fmtInt(xai?.sample_count)} />

                        {Array.isArray(xai?.top_features) && xai.top_features.length > 0 ? (
                          <div className="miniList">
                            {xai.top_features.slice(0, 3).map((item, idx) => (
                              <div key={idx} className="miniListRow">
                                <span>{String(item?.[0] ?? "—")}</span>
                                <strong>{fmt(item?.[1])}</strong>
                              </div>
                            ))}
                          </div>
                        ) : Array.isArray(xai?.cohorts) && xai.cohorts.length > 0 ? (
                          <div className="miniList">
                            {xai.cohorts.slice(0, 3).map((item, idx) => (
                              <div key={idx} className="miniListRow">
                                <span>{`Cluster ${item?.cluster}`}</span>
                                <strong>{fmtInt(item?.count)}</strong>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mutedText">No explainability summary stored yet.</div>
                        )}
                      </div>
                    </div>

                    <div className="analysisCard">
                      <div className="analysisHead">
                        <h3>Calibration</h3>
                        <span className={calDone ? "stateDone" : "stateIdle"}>
                          {calDone ? "Available" : "Not Run"}
                        </span>
                      </div>

                      <div className="analysisBody">
                        <InfoRow label="State" value={cal?.state || "—"} />
                        <InfoRow label="ECE" value={fmt(cal?.ece)} />
                        <InfoRow label="Brier" value={fmt(cal?.brier)} />
                        <InfoRow label="Avg Confidence" value={fmt(cal?.avg_confidence)} />
                        <InfoRow label="Avg Accuracy" value={fmt(cal?.avg_accuracy)} />
                      </div>
                    </div>

                    <div className="analysisCard">
                      <div className="analysisHead">
                        <h3>Privacy Attack</h3>
                        <span className={miaDone ? "stateDone" : "stateIdle"}>
                          {miaDone ? "Available" : "Not Run"}
                        </span>
                      </div>

                      <div className="analysisBody">
                        <InfoRow label="State" value={mia?.state || "—"} />
                        <InfoRow label="Attack AUC" value={fmt(mia?.attack_auc)} />
                        <InfoRow label="Attack Accuracy" value={fmt(mia?.attack_accuracy)} />
                        <InfoRow label="Leakage Score" value={fmt(mia?.leakage_score)} />
                        <InfoRow
                          label="Member vs Non-member"
                          value={
                            mia?.member_mean_confidence !== undefined &&
                            mia?.nonmember_mean_confidence !== undefined
                              ? `${fmt(mia?.member_mean_confidence)} / ${fmt(
                                  mia?.nonmember_mean_confidence
                                )}`
                              : "—"
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="quickLinks">
                    <button
                      className="smallGhost"
                      onClick={() => navigate("/explainability")}
                    >
                      Go to Explainability
                    </button>
                    <button
                      className="smallGhost"
                      onClick={() => navigate("/calibration")}
                    >
                      Go to Calibration
                    </button>
                    <button
                      className="smallGhost"
                      onClick={() => navigate("/privacy-attack")}
                    >
                      Go to Privacy Attack
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function KPI({ label, value }) {
  return (
    <div className="kpiBox">
      <div className="kpiLabel">{label}</div>
      <div className="kpiValue">{value}</div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="infoRow">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function fmt(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return Number(x).toFixed(4);
}

function fmtInt(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return String(Number(x));
}

function fmtSec(x) {
  if (x === null || x === undefined || Number.isNaN(Number(x))) return "—";
  return `${Number(x).toFixed(3)}s`;
}

function lastValid(arr) {
  if (!Array.isArray(arr)) return null;
  for (let i = arr.length - 1; i >= 0; i--) {
    const v = arr[i];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}

function fmtDate(x) {
  if (!x) return "—";
  const d = new Date(x);
  if (Number.isNaN(d.getTime())) return String(x);
  return d.toLocaleString();
}