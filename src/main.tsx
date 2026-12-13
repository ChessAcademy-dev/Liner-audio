import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./themes/tokens.css";
import "./index.css";
import { App } from "./app/App";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root-Element #root nicht gefunden.");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
