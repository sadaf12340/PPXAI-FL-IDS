import React, { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import "./Admin.css";

export default function Admin() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [username, setUsername] = useState("");

  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");

  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadExperiments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/experiments/");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("Failed to load experiments");
    } finally {
      setLoading(false);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const res = await api.get("/api/admin/me/");
      if (res.data.is_admin) {
        setIsAdmin(true);
        setUsername(res.data.username);
        await loadExperiments();
      }
    } catch {
      setIsAdmin(false);
    } finally {
      setAuthChecked(true);
    }
  }, [loadExperiments]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  async function login() {
    setError("");
    try {
      const res = await api.post("/api/admin/login/", {
        username: loginUser,
        password: loginPass,
      });

      if (res.data.is_admin) {
        setIsAdmin(true);
        setUsername(res.data.username);
        await loadExperiments();
      }
    } catch {
      setError("Invalid admin credentials");
    }
  }

  async function logout() {
    await api.post("/api/admin/logout/");
    setIsAdmin(false);
    setUsername("");
    setItems([]);
  }

  async function deleteExperiment(id) {
    if (!window.confirm("Delete experiment permanently?")) return;
    await api.delete(`/api/admin/delete/${id}/`);
    await loadExperiments();
  }

  async function clearResults(id) {
    if (!window.confirm("Clear analysis results?")) return;
    await api.post(`/api/admin/clear-results/${id}/`);
    await loadExperiments();
  }

  if (!authChecked) {
    return <div className="adminLoading">Checking session...</div>;
  }

  if (!isAdmin) {
    return (
      <div className="adminLogin">
        <div className="adminLoginBox">
          <div className="adminLoginBadge">Restricted Research Access</div>
          <h2>Admin Login</h2>
          <p>
            Sign in with your Django admin credentials to access experiment deletion
            and result-management controls.
          </p>

          <div className="adminLoginForm">
            <input
              placeholder="Username"
              value={loginUser}
              onChange={(e) => setLoginUser(e.target.value)}
            />

            <input
              type="password"
              placeholder="Password"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
            />

            <button onClick={login}>Login</button>
          </div>

          {error && <div className="adminError">{error}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="adminRoot">
      <div className="adminGlow adminGlowA" />
      <div className="adminGlow adminGlowB" />

      <div className="adminCard">
        <div className="adminHeader">
          <h2>Admin Control Panel</h2>
          <div>
            Logged in as <b>{username}</b>
            <button onClick={logout}>Logout</button>
          </div>
        </div>

        {loading && <div className="infoBox">Loading experiments...</div>}
        {error && <div className="errBox">{error}</div>}

        <div className="tableWrap">
          <table className="adminTable">
            <thead>
              <tr>
                <th>ID</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Accuracy</th>
                <th>F1</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {items.map((exp) => (
                <tr key={exp.id}>
                  <td className="monoCell">{exp.id.slice(0, 8)}</td>

                  <td>
                    <span className={`modePill mode-${String(exp.mode || "").toLowerCase()}`}>
                      {exp.mode}
                    </span>
                  </td>

                  <td>{exp.status}</td>
                  <td>{exp?.test_metrics?.accuracy?.toFixed?.(4) || "-"}</td>
                  <td>{exp?.test_metrics?.f1?.toFixed?.(4) || "-"}</td>

                  <td>
  <div className="actionRow">
    <button
      className="smallBtn"
      onClick={() => window.open(`/result/${exp.id}`, "_blank")}
    >
      Open
    </button>

    <button
      className="smallBtn warnBtn"
      onClick={() => clearResults(exp.id)}
    >
      Clear Results
    </button>

    <button
      className="smallBtn dangerBtn"
      onClick={() => deleteExperiment(exp.id)}
    >
      Delete
    </button>
  </div>
</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}