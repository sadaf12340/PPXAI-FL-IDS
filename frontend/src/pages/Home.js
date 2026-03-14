// src/pages/Home.js
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();

  // little animated counters (no libs)
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => Math.min(x + 1, 60)), 20);
    return () => clearInterval(t);
  }, []);

  const [mode, setMode] = useState("ppxai"); // default PPXAI

const demoByMode = useMemo(() => {
  // Use your own approximate numbers for now; later we will fetch real ones
  const data = {
    baseline: {
      title: "Baseline FL",
      stats: [
        { label: "Accuracy", target: 0.829 },
        { label: "ROC-AUC", target: 0.991 },
        { label: "PR-AUC", target: 0.874 },
        { label: "Brier", target: 0.008 },
      ],
      badge: "Fastest",
    },
    dp: {
      title: "DP-FL (Opacus)",
      stats: [
        { label: "Accuracy", target: 0.763 },
        { label: "F1", target: 0.696 },
        { label: "ε (spent)", target: 2.00 },
        { label: "Runtime", target: 1.25 }, // relative multiplier
      ],
      badge: "More Private",
    },
    ppxai: {
      title: "PPXAI (DP + HE)",
      stats: [
        { label: "Accuracy", target: 0.762 },
        { label: "F1", target: 0.696 },
        { label: "ε (spent)", target: 2.00 },
        { label: "HE Overhead", target: 1.10 }, // relative multiplier
      ],
      badge: "Most Secure",
    },
  };
  return data[mode];
}, [mode]);

const stats = useMemo(() => {
  const k = tick / 60;
  const lerp = (a, b) => a + (b - a) * k;

  return demoByMode.stats.map((s) => {
    const val = lerp(0, s.target);
    const pretty =
      s.label.includes("Runtime") || s.label.includes("Overhead")
        ? `${val.toFixed(2)}x`
        : s.label.includes("ε")
        ? val.toFixed(2)
        : val.toFixed(3);

    return { label: s.label, value: pretty };
  });
}, [tick, demoByMode]);

  return (
    <div className="homeRoot">
      <div className="bgGlow" />

      <section className="hero">
        <div className="heroLeft">
          <div className="pill">
            <span className="dot" />
            PPXAI-FL • Privacy-Preserving XAI IDS
          </div>

          <h1 className="title">
            Dynamic Deception-Driven
            <span className="titleAccent"> Intrusion Detection</span>
            <br />
            for Edge-IoT
          </h1>

          <p className="subtitle">
            Run federated IDS experiments with Baseline / DP / PPXAI (DP+HE),
            track ε privacy budget, calibrate confidence, and validate membership
            inference resistance — all in one research-grade dashboard.
          </p>

          <div className="ctaRow">
            <button className="btnPrimary" onClick={() => navigate("/experiment")}>
              Launch Experiment
            </button>
            <button className="btnGhost" onClick={() => navigate("/architecture")}>
              View Architecture
            </button>
          </div>

          <div className="miniRow">
            <div className="miniCard">
              <div className="miniK">Modes</div>
              <div className="miniV">Baseline • DP • PPXAI</div>
            </div>
            <div className="miniCard">
              <div className="miniK">Dataset</div>
              <div className="miniV">CICIoT23</div>
            </div>
            <div className="miniCard">
              <div className="miniK">Outputs</div>
              <div className="miniV">Accuracy • F1 • ROC/PR • ECE • MIA</div>
            </div>
          </div>
          <div className="tagRow">
  <span className="chipTag">DP ε Budget</span>
  <span className="chipTag">HE Secure Aggregation</span>
  <span className="chipTag">Calibration</span>
  <span className="chipTag">MIA Robustness</span>
</div>
        </div>

        <div className="heroRight">
          <div className="glassPanel">
            <div className="panelHeader">
            <div className="panelTitle">Live Research Snapshot</div>
            <div className="panelHint">
                {demoByMode.title} • {demoByMode.badge} • demo (will become real from backend)
            </div>
        </div>


        <div className="modeRow">
  <button
    className={"modeBtn" + (mode === "baseline" ? " active" : "")}
    onClick={() => setMode("baseline")}
  >
    Baseline
  </button>
  <button
    className={"modeBtn" + (mode === "dp" ? " active" : "")}
    onClick={() => setMode("dp")}
  >
    DP
  </button>
  <button
    className={"modeBtn" + (mode === "ppxai" ? " active" : "")}
    onClick={() => setMode("ppxai")}
  >
    PPXAI
  </button>
</div>


            <div className="statsGrid">
              {stats.map((s) => (
                <div key={s.label} className="statCard">
                  <div className="statLabel">{s.label}</div>
                  <div className="statValue">{s.value}</div>
                </div>
              ))}
            </div>

            <div className="divider" />

            <div className="timeline">
              <div className="step active">
                <div className="stepDot" />
                <div>
                  <div className="stepTitle">Run FL</div>
                  <div className="stepText">Rounds, clients, sample fraction</div>
                </div>
              </div>
              <div className="step">
                <div className="stepDot" />
                <div>
                  <div className="stepTitle">Add DP</div>
                  <div className="stepText">Track ε, δ, grad clipping</div>
                </div>
              </div>
              <div className="step">
                <div className="stepDot" />
                <div>
                  <div className="stepTitle">Secure Aggregation</div>
                  <div className="stepText">HE aggregation (PPXAI mode)</div>
                </div>
              </div>
              <div className="step">
                <div className="stepDot" />
                <div>
                  <div className="stepTitle">Trust Layer</div>
                  <div className="stepText">Calibration + Explainability + MIA</div>
                </div>
              </div>
            </div>

            <div className="panelActions">
              <button className="btnTiny" onClick={() => navigate("/history")}>
                View History
              </button>
              <button className="btnTinyGhost" onClick={() => navigate("/dataset")}>
                Dataset Info
              </button>
            </div>
          </div>

          
        </div>
      </section>
      <section className="aboutSection">
  <h2 className="sectionTitle">What is PPXAI-FL IDS?</h2>

  <p className="sectionText">
    PPXAI-FL IDS is a privacy-preserving federated intrusion detection system
    designed for large-scale IoT networks. The platform integrates federated
    learning, differential privacy, homomorphic encryption and explainable AI
    to provide secure collaborative training without exposing sensitive
    network data.
  </p>

  <div className="featureGrid">
    <div className="featureCard">
      <h3>Federated Learning</h3>
      <p>
        Multiple clients train intrusion detection models locally while
        sharing only model updates instead of raw traffic data.
      </p>
    </div>

    <div className="featureCard">
      <h3>Differential Privacy</h3>
      <p>
        Gradient clipping and Gaussian noise protect client updates from
        inference attacks while maintaining high detection accuracy.
      </p>
    </div>

    <div className="featureCard">
      <h3>Homomorphic Encryption</h3>
      <p>
        Model updates are encrypted using CKKS homomorphic encryption
        enabling secure aggregation without revealing local gradients.
      </p>
    </div>

    <div className="featureCard">
      <h3>Explainability + Calibration</h3>
      <p>
        The system provides interpretable intrusion explanations using
        SHAP-based analysis and improves prediction confidence with
        probability calibration.
      </p>
    </div>
  </div>
</section>
<section className="pipelineSection">
  <h2 className="sectionTitle">Research Pipeline</h2>
  <p className="sectionText">
    End-to-end flow from edge-IoT traffic to privacy-preserving learning, explainability,
    calibration, and MIA robustness checks.
  </p>

  <div className="pipelineGrid">
    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 1</span>
        <h3>Edge-IoT Data</h3>
      </div>
      <p>Local network flows stay on-device. Only model updates leave the client.</p>
      <div className="pipeMeta">Clients: configurable</div>
    </div>

    <div className="pipeArrow">→</div>

    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 2</span>
        <h3>Federated Training</h3>
      </div>
      <p>Clients train locally for E epochs, server aggregates for R rounds.</p>
      <div className="pipeMeta">Rounds • Clients • Sample fraction</div>
    </div>

    <div className="pipeArrow">→</div>

    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 3</span>
        <h3>Differential Privacy</h3>
      </div>
      <p>Gradient clipping + noise; track ε, δ and privacy spend over rounds.</p>
      <div className="pipeMeta">Opacus • ε budget</div>
    </div>

    <div className="pipeArrow">→</div>

    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 4</span>
        <h3>Secure Aggregation</h3>
      </div>
      <p>Encrypted aggregation in PPXAI mode for stronger update confidentiality.</p>
      <div className="pipeMeta">HE (CKKS) • PPXAI</div>
    </div>
  </div>

  <div className="pipelineGrid pipelineGrid2">
    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 5</span>
        <h3>Explainability</h3>
      </div>
      <p>Explain predictions and highlight feature contributions for IDS decisions.</p>
      <div className="pipeMeta">SHAP-style insights</div>
    </div>

    <div className="pipeArrow">→</div>

    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 6</span>
        <h3>Calibration</h3>
      </div>
      <p>Make confidence reliable using calibration curves, ECE and Brier score.</p>
      <div className="pipeMeta">ECE • Reliability</div>
    </div>

    <div className="pipeArrow">→</div>

    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Step 7</span>
        <h3>Privacy Attack (MIA)</h3>
      </div>
      <p>Evaluate membership inference resistance for baseline vs DP vs PPXAI.</p>
      <div className="pipeMeta">Attack success • Risk</div>
    </div>

    <div className="pipeArrow">→</div>

    <div className="pipeCard">
      <div className="pipeTop">
        <span className="pipeBadge">Final</span>
        <h3>Result Dashboard</h3>
      </div>
      <p>One experiment record: metrics, curves, ε, runtime, and history tracking.</p>
      <div className="pipeMeta">Saved to History</div>
    </div>
  </div>

  <div className="pipelineCtaRow">
    <button className="btnPrimary" onClick={() => navigate("/experiment")}>
      Run Live Experiment
    </button>
    <button className="btnGhost" onClick={() => navigate("/history")}>
      Browse History
    </button>
  </div>
</section>
<section className="belowHero">
  <div className="sectionHead">
    <h2>What you can do in this platform</h2>
    <p>
      Run privacy-preserving federated IDS experiments, inspect explainability,
      validate calibration quality, and test membership inference attack (MIA)
      resistance — all tied to each experiment run.
    </p>
  </div>

  <div className="featureGrid">
    <div className="featureCard">
      <div className="featureTitle">Live Federated Experiment</div>
      <div className="featureText">
        Choose Baseline / DP / PPXAI, set clients, rounds, sample fraction and ε.
        Launch → auto-redirect to the Result page.
      </div>
      <button className="featureBtn" onClick={() => navigate("/experiment")}>
        Open Experiment
      </button>
    </div>

    <div className="featureCard">
      <div className="featureTitle">Explainability</div>
      <div className="featureText">
        Show local + global explanations (what features drive decisions) and attach
        them to your experiment history.
      </div>
      <button className="featureBtnGhost" onClick={() => navigate("/explainability")}>
        Open Explainability
      </button>
    </div>

    <div className="featureCard">
      <div className="featureTitle">Calibration</div>
      <div className="featureText">
        Reliability curves + ECE/Brier so confidence scores become trustworthy —
        not just accurate.
      </div>
      <button className="featureBtnGhost" onClick={() => navigate("/calibration")}>
        Open Calibration
      </button>
    </div>

    <div className="featureCard">
      <div className="featureTitle">Privacy Attack (MIA)</div>
      <div className="featureText">
        Evaluate membership inference risk per run and compare Baseline vs DP vs PPXAI.
      </div>
      <button className="featureBtnGhost" onClick={() => navigate("/privacy-attack")}>
        Open MIA
      </button>
    </div>
  </div>
</section>
    </div>
  );
}