import React from "react";
import { createRoot } from "react-dom/client";
import WorkspaceGate from "./components/WorkspaceGate.jsx";
import "./styles.css";
import "./theme.css";
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <WorkspaceGate />
  </React.StrictMode>,
);
