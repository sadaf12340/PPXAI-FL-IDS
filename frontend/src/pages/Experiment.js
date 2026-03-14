import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import "./Experiment.css";

const presets = {
  baseline: {
    rounds: 8,
    clients: 3,
    local_epochs: 1,
    sample_fraction: 0.3,
    // dp knobs ignored
  },
  dp: {
    rounds: 8,
    clients: 3,
    local_epochs: 1,
    sample_fraction: 0.3,
    epsilon: 2.0,
    delta: 1e-5,
    max_grad_norm: 1.0,
  },
  ppxai: {
    rounds: 8,
    clients: 3,
    local_epochs: 1,
    sample_fraction: 0.3,
    epsilon: 2.0,
    delta: 1e-5,
    max_grad_norm: 1.0,
  },
};

export default function Experiment() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("ppxai");
  const [rounds, setRounds] = useState(presets.ppxai.rounds);
  const [clients, setClients] = useState(presets.ppxai.clients);
  const [localEpochs, setLocalEpochs] = useState(presets.ppxai.local_epochs);
  const [sampleFraction, setSampleFraction] = useState(presets.ppxai.sample_fraction);

  const [epsilon, setEpsilon] = useState(presets.ppxai.epsilon);
  const [delta, setDelta] = useState(presets.ppxai.delta);
  const [maxGradNorm, setMaxGradNorm] = useState(presets.ppxai.max_grad_norm);

  const [sampleTrain, setSampleTrain] = useState(200000);
  const [sampleTest, setSampleTest] = useState(50000);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isDpLike = useMemo(() => mode === "dp" || mode === "ppxai", [mode]);

  function applyPreset(nextMode) {
    const p = presets[nextMode];
    setMode(nextMode);
    setRounds(p.rounds);
    setClients(p.clients);
    setLocalEpochs(p.local_epochs);
    setSampleFraction(p.sample_fraction);
    if (p.epsilon !== undefined) setEpsilon(p.epsilon);
    if (p.delta !== undefined) setDelta(p.delta);
    if (p.max_grad_norm !== undefined) setMaxGradNorm(p.max_grad_norm);
  }

  async function runExperiment() {
    setError("");
    setLoading(true);
    try {
      const payload = {
        mode,
        rounds: Number(rounds),
        clients: Number(clients),
        local_epochs: Number(localEpochs),
        sample_fraction: Number(sampleFraction),
        sample_train: Number(sampleTrain),
        sample_test: Number(sampleTest),
      };

      if (isDpLike) {
        payload.epsilon = Number(epsilon);
        payload.delta = Number(delta);
        payload.max_grad_norm = Number(maxGradNorm);
      }

      const res = await api.post("/api/ppxai/run/", payload);
const data = res?.data;
const id = data?.experiment_id;
if (!id) throw new Error("No experiment_id returned from backend.");

// Backup (so refresh doesn't lose it)
localStorage.setItem(`exp:${id}`, JSON.stringify(data));

// Navigate + pass data to Result page immediately
navigate(`/result/${id}`, { state: data });
    } catch (e) {
      setError(
        e?.response?.data?.error ||
          e?.message ||
          "Failed to run experiment. Check backend console."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="expRoot">
      <div className="expCard">
        <div className="expHeader">
          <h1>Live Experiment</h1>
          <p>Configure Baseline / DP / PPXAI and launch the run (redirects to Result).</p>
        </div>

        <div className="modeRow">
          <button
            className={"modeBtn " + (mode === "baseline" ? "active" : "")}
            onClick={() => applyPreset("baseline")}
            disabled={loading}
          >
            Baseline
          </button>
          <button
            className={"modeBtn " + (mode === "dp" ? "active" : "")}
            onClick={() => applyPreset("dp")}
            disabled={loading}
          >
            DP
          </button>
          <button
            className={"modeBtn " + (mode === "ppxai" ? "active" : "")}
            onClick={() => applyPreset("ppxai")}
            disabled={loading}
          >
            PPXAI (DP + HE)
          </button>
        </div>

        <div className="grid">
          <Field label="Rounds" value={rounds} setValue={setRounds} type="number" min="1" disabled={loading} />
          <Field label="Clients" value={clients} setValue={setClients} type="number" min="2" disabled={loading} />
          <Field label="Local Epochs" value={localEpochs} setValue={setLocalEpochs} type="number" min="1" disabled={loading} />
          <Field
            label="Sample Fraction"
            value={sampleFraction}
            setValue={setSampleFraction}
            type="number"
            step="0.05"
            min="0.05"
            max="1"
            disabled={loading}
          />

          <Field label="Sample Train" value={sampleTrain} setValue={setSampleTrain} type="number" min="1000" disabled={loading} />
          <Field label="Sample Test" value={sampleTest} setValue={setSampleTest} type="number" min="1000" disabled={loading} />
        </div>

        {isDpLike && (
          <>
            <div className="sectionTitle">DP Controls</div>
            <div className="grid">
              <Field label="Epsilon (ε)" value={epsilon} setValue={setEpsilon} type="number" step="0.1" min="0.1" disabled={loading} />
              <Field label="Delta (δ)" value={delta} setValue={setDelta} type="number" step="0.00001" disabled={loading} />
              <Field label="Max Grad Norm" value={maxGradNorm} setValue={setMaxGradNorm} type="number" step="0.1" min="0.1" disabled={loading} />
              <div className="hintBox">
                DP adds overhead (slower). PPXAI adds HE overhead too, but you can keep sample sizes smaller for web UX.
              </div>
            </div>
          </>
        )}

        {error && <div className="err">{error}</div>}

        <div className="actions">
          <button className="runBtn" onClick={runExperiment} disabled={loading}>
            {loading ? "Running..." : "Run Experiment"}
          </button>
          <button className="ghostBtn" onClick={() => navigate("/history")} disabled={loading}>
            View History
          </button>
        </div>

        {loading && (
          <div className="loadingBox">
            <div className="spinner" />
            <div>
              <div className="loadingTitle">Training in progress</div>
              <div className="loadingText">
                This can take longer in DP/PPXAI. Keep the tab open.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, setValue, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} onChange={(e) => setValue(e.target.value)} {...props} />
    </label>
  );
}