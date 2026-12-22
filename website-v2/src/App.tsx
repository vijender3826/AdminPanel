import { lazy, Suspense, useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { useReveal } from "./components/useReveal";
import Home from "./pages/Home";
import RolePage from "./pages/RolePage";
import About from "./pages/About";
import Contact from "./pages/Contact";
import ProfileDownload from "./pages/ProfileDownload";
import NotFound from "./pages/NotFound";
import Explore from "./pages/Explore";
import Download from "./pages/Download";
import Guide from "./pages/Guide";
import { applySeo } from "./seo";
import { useClientValue } from "./components/useClientValue";
import { XMAS } from "./christmas/season";

const Christmas = lazy(() => import("./christmas/Christmas"));

function ScrollToTop() {
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

export default function App() {
  useReveal();
  const { pathname } = useLocation();
  useEffect(() => applySeo(pathname), [pathname]);
  const christmas = useClientValue(XMAS, false);
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <ScrollToTop />
      <Header />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/influencers" element={<RolePage key="influencers" role="influencers" />} />
          <Route path="/brands" element={<RolePage key="brands" role="brands" />} />
          <Route path="/videographers" element={<RolePage key="videographers" role="videographers" />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/creator" element={<Navigate to="/influencers" replace />} />
          <Route path="/brand" element={<Navigate to="/brands" replace />} />
          <Route path="/videographer" element={<Navigate to="/videographers" replace />} />
          <Route path="/contact-us" element={<Navigate to="/contact" replace />} />
          <Route path="/best-auto-dm-tool" element={<Navigate to="/auto-dm" replace />} />
          <Route path="/auto-dm" element={<Explore page="auto-dm" />} />
          <Route path="/pricing" element={<Explore page="pricing" />} />
          <Route path="/careers" element={<Explore page="careers" />} />
          <Route path="/blog" element={<Explore page="blog" />} />
          <Route path="/blog/:slug" element={<Guide />} />
          <Route path="/download" element={<Download />} />
          <Route path="/p/:role/:id" element={<ProfileDownload />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      {christmas && <Suspense fallback={null}><Christmas /></Suspense>}
    </>
  );
}
