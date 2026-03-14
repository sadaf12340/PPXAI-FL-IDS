import React from "react";
import { NavLink } from "react-router-dom";
import {
  Home,
  Network,
  Database,
  FlaskConical,
  ScanEye,
  SlidersHorizontal,
  ShieldAlert,
  History,
  Settings,
} from "lucide-react";
import "./Navbar.css";

const links = [
  { to: "/", label: "Home", icon: Home },
  { to: "/architecture", label: "Architecture", icon: Network },
  { to: "/dataset", label: "Dataset", icon: Database },
  { to: "/experiment", label: "Experiment", icon: FlaskConical },
  { to: "/explainability", label: "Explainability", icon: ScanEye },
  { to: "/calibration", label: "Calibration", icon: SlidersHorizontal },
  { to: "/privacy-attack", label: "Privacy Attack", icon: ShieldAlert },
  { to: "/history", label: "History", icon: History },
  { to: "/admin", label: "Admin", icon: Settings },
];

export default function Navbar() {
  return (
    <div className="bottomNavWrapper">
      <div className="bottomNav">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              "navItem" + (isActive ? " active" : "")
            }
          >
            <Icon size={16} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}