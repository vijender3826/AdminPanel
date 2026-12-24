import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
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
import "./styles/lavender.css";

if (XMAS) document.documentElement.dataset.xmas = "on";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
// Built pages arrive with their HTML already in place (tools/prerender.mjs); the dev server and /p/ links start empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
