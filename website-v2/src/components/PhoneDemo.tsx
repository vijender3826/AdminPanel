import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Auto-playing phone that walks through the real influencer flow:
 * pick role -> mobile number -> OTP -> Connect Instagram -> Allow -> verified profile -> apply to a campaign.
 * A "finger" dot moves to each button (found by data-tap) and taps it. Loops forever; pauses when off-screen.
 * All numbers shown are sample data.
 */

type SceneKey = "splash" | "role" | "mobile" | "otp" | "connect" | "insta" | "profile" | "campaign";
interface Scene {
  key: SceneKey;
  ms: number;
  taps: { at: number; target: string }[];
  step: number; // index in STEPS for the caption
}

const SCENES: Scene[] = [
  { key: "splash", ms: 1500, taps: [], step: 0 },
  { key: "role", ms: 3200, taps: [{ at: 1300, target: "influencer" }, { at: 2500, target: "continue" }], step: 0 },
  { key: "mobile", ms: 3300, taps: [{ at: 2500, target: "send-otp" }], step: 1 },
  { key: "otp", ms: 2900, taps: [], step: 1 },
  { key: "connect", ms: 2700, taps: [{ at: 1800, target: "connect" }], step: 2 },
  { key: "insta", ms: 3200, taps: [{ at: 2300, target: "allow" }], step: 2 },
  { key: "profile", ms: 3600, taps: [], step: 2 },
  { key: "campaign", ms: 3800, taps: [{ at: 1900, target: "apply" }], step: 3 },
];
const STEPS = ["Pick your role", "Verify mobile", "Connect Instagram", "Get campaigns"];
const TOTAL = SCENES.reduce((s, x) => s + x.ms, 0);
const PHONE = "98765 43210";

/** The phone is laid out at 300 x 633 px and scaled as one piece to fit the viewport (smooth on resize). */
const PHONE_W = 300;
const PHONE_H = 633;
function phoneScale() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w <= 900) return Math.min(1.05, (w * 0.78) / PHONE_W); // stacked layout: fit the width
  // side-by-side: leave room for the header, the step chips and some air
  return Math.max(0.62, Math.min(1.3, (h - 230) / PHONE_H, (w * 0.3) / PHONE_W));
}
function usePhoneScale() {
  const [k, setK] = useState(() => (typeof window === "undefined" ? 1 : phoneScale()));
  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setK(phoneScale()));
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return k;
}
const OTP = "123456";

function locate(elapsed: number) {
  let t = elapsed % TOTAL;
  for (let i = 0; i < SCENES.length; i++) {
    if (t < SCENES[i].ms) return { i, t };
    t -= SCENES[i].ms;
  }
  return { i: 0, t: 0 };
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${Math.round(n)}`);

export function PhoneDemo() {
  const [elapsed, setElapsed] = useState(0);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const scale = usePhoneScale();
  const screenRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Clock: advances only while the phone is visible and the tab is active.
  useEffect(() => {
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.2 });
    if (rootRef.current) io.observe(rootRef.current);
    let last = performance.now();
    // ~30 fps state clock; CSS transitions do the smooth in-between frames.
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(now - last, 100);
      last = now;
      if (visible && !document.hidden) setElapsed((e) => e + dt);
    }, 33);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, []);

  const { i, t } = locate(elapsed);
  const scene = SCENES[i];
  const nextTap = scene.taps.find((tp) => t < tp.at + 350);
  const target = nextTap?.target ?? null;
  const tapping = !!nextTap && t >= nextTap.at && t < nextTap.at + 350;
  const done = (name: string) => scene.taps.some((tp) => tp.target === name && t >= tp.at);

  // Move the finger to the centre of the next button.
  useLayoutEffect(() => {
    const screen = screenRef.current;
    if (!screen || !target) return setCursor(null);
    const el = screen.querySelector<HTMLElement>(`[data-tap="${target}"]`);
    if (!el) return setCursor(null);
    const s = screen.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // rects are in scaled (screen) pixels; the finger lives inside the unscaled phone
    const f = s.width / (screen.offsetWidth || s.width);
    setCursor({ x: (r.left - s.left + r.width * 0.62) / f, y: (r.top - s.top + r.height * 0.55) / f });
  }, [target, i, scale]);

  const typed = PHONE.slice(0, Math.floor(clamp((t - 300) / 1700) * PHONE.length));
  const otpCount = Math.floor(clamp((t - 300) / 1500) * OTP.length);
  const grow = clamp((t - 700) / 1600);

  return (
    <div className="demo" ref={rootRef}>
      <div className="phone-box" style={{ width: PHONE_W * scale, height: PHONE_H * scale }}>
      <div className="phone-scale" style={{ transform: `scale(${scale})` }}>
      <div className="phone" aria-hidden="true">
        <div className="phone-notch" />
        <div className="phone-screen" ref={screenRef}>
          <div className="phone-status label">
            <span>9:41</span>
            <span>5G ▮▮▮</span>
          </div>

          <div className={`scene scene-${scene.key}`} key={scene.key}>
            {scene.key === "splash" && (
              <div className="d-splash">
                <img src="/brand/logo-mark.png" alt="" />
                <b>CollabSkool</b>
              </div>
            )}

            {scene.key === "role" && (
              <>
                <p className="d-kicker label">Step 1 of 3</p>
                <h4 className="d-title">Select your role</h4>
                <div className="d-options">
                  {["Influencer", "Brand", "Videographer"].map((r) => (
                    <div
                      key={r}
                      data-tap={r === "Influencer" ? "influencer" : undefined}
                      className={`d-option ${r === "Influencer" && done("influencer") ? "is-on" : ""}`}
                    >
                      <span className="d-radio" />
                      {r}
                    </div>
                  ))}
                </div>
                <div data-tap="continue" className={`d-btn ${done("influencer") ? "" : "is-off"}`}>
                  Continue
                </div>
              </>
            )}

            {scene.key === "mobile" && (
              <>
                <p className="d-kicker label">Influencer · Sign up</p>
                <h4 className="d-title">Your mobile number</h4>
                <div className="d-field">
                  <span className="d-cc">+91</span>
                  <span>{typed}</span>
                  <span className="d-caret" />
                </div>
                <p className="d-hint">We'll send a 6-digit OTP</p>
                <div data-tap="send-otp" className={`d-btn ${typed.length === PHONE.length ? "" : "is-off"}`}>
                  {done("send-otp") ? "Sending…" : "Send OTP"}
                </div>
              </>
            )}

            {scene.key === "otp" && (
              <>
                <p className="d-kicker label">+91 {PHONE}</p>
                <h4 className="d-title">Enter the OTP</h4>
                <div className="d-otp">
                  {OTP.split("").map((d, k) => (
                    <span key={k} className={k < otpCount ? "is-on" : ""}>
                      {k < otpCount ? d : ""}
                    </span>
                  ))}
                </div>
                <div className={`d-verified ${t > 2050 ? "is-on" : ""}`}>✓ Number verified</div>
              </>
            )}

            {scene.key === "connect" && (
              <>
                <p className="d-kicker label">Step 3 of 3</p>
                <h4 className="d-title">Show brands your real reach</h4>
                <p className="d-hint">Connect your Instagram professional account. We only read your profile and insights.</p>
                <div className="d-perm">
                  <span>✓ Followers &amp; posts</span>
                  <span>✓ Reach &amp; insights</span>
                  <span>✕ We never post for you</span>
                </div>
                <div data-tap="connect" className="d-btn d-btn-ig">
                  <span className="d-ig" /> Connect Instagram
                </div>
              </>
            )}

            {scene.key === "insta" && (
              <div className="d-sheet">
                <div className="d-sheet-head">
                  <span className="d-ig d-ig-lg" />
                  <b>Instagram</b>
                </div>
                <p className="d-sheet-title">
                  Allow <b>CollabSkool</b> to access your account?
                </p>
                <div className="d-sheet-list">
                  <span>Profile info and media</span>
                  <span>Account insights</span>
                </div>
                <div className="d-sheet-actions">
                  <span className="d-link">Cancel</span>
                  <div data-tap="allow" className="d-btn d-btn-blue">
                    {done("allow") ? "Connecting…" : "Allow"}
                  </div>
                </div>
              </div>
            )}

            {scene.key === "profile" && (
              <>
                <div className="d-toast">✓ Instagram connected</div>
                <div className="d-profile">
                  <div className="d-avatar" />
                  <div>
                    <b>@yourhandle</b>
                    <p className="label d-badge">● Verified with Instagram</p>
                  </div>
                </div>
                <div className="d-stats">
                  <div><b>{fmt(12400 * grow)}</b><span className="label">Followers</span></div>
                  <div><b>{fmt(248 * grow)}</b><span className="label">Posts</span></div>
                  <div><b>{fmt(48200 * grow)}</b><span className="label">Reach</span></div>
                </div>
                <div className="d-grid">
                  {Array.from({ length: 6 }).map((_, k) => (
                    <span key={k} style={{ animationDelay: `${600 + k * 120}ms` }} />
                  ))}
                </div>
              </>
            )}

            {scene.key === "campaign" && (
              <>
                <p className="d-kicker label">For you</p>
                <h4 className="d-title">New campaigns</h4>
                <div className="d-camp">
                  <p className="label">Skincare · Brand campaign</p>
                  <b>Reel for a summer launch</b>
                  <div className="d-camp-row">
                    <span className="label">₹8,000 · 2 reels</span>
                    <div data-tap="apply" className={`d-pill ${done("apply") ? "is-done" : ""}`}>
                      {done("apply") ? "Applied ✓" : "Apply"}
                    </div>
                  </div>
                </div>
                <div className="d-camp is-dim">
                  <p className="label">Food · Shoutout</p>
                  <b>Store opening video</b>
                </div>
                <div className={`d-toast d-toast-bottom ${t > 2300 ? "is-on" : ""}`}>Application sent to the brand</div>
              </>
            )}
          </div>

          {cursor && (
            <span
              className={`d-finger ${tapping ? "is-tap" : ""}`}
              style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
            />
          )}
        </div>
      </div>
      </div>
      </div>

      <ol className="demo-steps" aria-label="How the app works">
        {STEPS.map((s, k) => (
          <li key={s} className={k === scene.step ? "is-on" : k < scene.step ? "is-past" : ""}>
            <span className="label">0{k + 1}</span> {s}
          </li>
        ))}
      </ol>
    </div>
  );
}
