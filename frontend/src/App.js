import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import Architecture from "./pages/Architecture";
import Dataset from "./pages/Dataset";
import Experiment from "./pages/Experiment";
import Explainability from "./pages/Explainability";
import Calibration from "./pages/Calibration";
import PrivacyMIA from "./pages/PrivacyMIA";
import History from "./pages/History";
import Admin from "./pages/Admin";
import Result from "./pages/Result";


export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/architecture" element={<Architecture />} />
        <Route path="/dataset" element={<Dataset />} />
        <Route path="/experiment" element={<Experiment />} />
        <Route path="/explainability" element={<Explainability />} />
        <Route path="/calibration" element={<Calibration />} />
        <Route path="/privacy-attack" element={<PrivacyMIA />} />
        <Route path="/history" element={<History />} />
        <Route path="/admin" element={<Admin />} />
        

        {/* Result page with experiment id */}
        <Route path="/result/:experimentId" element={<Result />} />

        {/* fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Navbar />
    </>
  );
}