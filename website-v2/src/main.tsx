import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { XMAS } from "./christmas/season";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/demo.css";
import "./styles/theme.css";
import "./styles/landing.css";
import "./styles/roles.css";
import "./styles/hero.css";
import "./styles/pages.css";
import "./styles/mascot.css";

if (XMAS) document.documentElement.dataset.xmas = "on";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
