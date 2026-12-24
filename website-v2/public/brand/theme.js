// Called synchronously in the head, before React or the static policy pages paint.
(function () {
  const colors = { lavender: "#faf8ff", light: "#f4fbf8", dark: "#061412" };
  function apply(value) {
    const theme = Object.prototype.hasOwnProperty.call(colors, value) ? value : "lavender";
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colors[theme]);
    const purple = theme === "lavender";
    document.querySelector('link[rel="icon"]')?.setAttribute("href", purple ? "/brand/logo-mark-lavender.svg" : "/favicon.ico");
    document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute("href", purple ? "/brand/app-icon-lavender.png" : "/brand/app-icon.png");
    window.dispatchEvent(new Event("cs-theme-change"));
  }
  let saved;
  try { saved = localStorage.getItem("cs-theme-v2"); } catch {}
  apply(new URLSearchParams(location.search).get("theme") || saved);
  window.addEventListener("cs-select-theme", e => apply(e.detail));
})();
