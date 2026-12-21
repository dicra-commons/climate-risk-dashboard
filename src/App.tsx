import React from "react";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<Home />} />
        <Route path="/analytics" element={<Home />} />
        <Route path="/profile" element={<Home />} />
        <Route path="*" element={<Navigate to="/map" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
