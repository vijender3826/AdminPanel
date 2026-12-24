import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";

export { headHtml, PRERENDER, robots, sitemap } from "./seo";

/** Used only by tools/prerender.mjs during the build. */
export function render(path: string) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={path} future={{ v7_startTransition: true, v7_relativeSplatPath: true } as object}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
}
