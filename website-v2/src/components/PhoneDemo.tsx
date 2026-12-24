import { useTheme } from "./ThemeToggle";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Arrow } from "./Icons";

const steps = [
  { name: "Choose your role", text: "Select Influencer, Brand, Videographer or User. Your mobile number is linked to one role." },
  { name: "Verify your mobile", text: "Enter your number and the one-time password you receive. New members then set up their profile." },
  { name: "Show your work", text: "As an influencer, connect your Instagram Creator or Business account and add work to your portfolio." },
  { name: "Apply to a campaign", text: "Check the brief, deliverables and compensation. If they fit, apply and track the brand’s response." },
];

export function PhoneDemo() {
  const lavender = useTheme() === "lavender";
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => setPlaying(false);
    const onVisibility = () => { if (document.hidden) stop(); };
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", onVisibility);
    const io = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (!entry.isIntersecting) stop();
    }) : null;
    if (io) io.observe(ref.current!);
    else setVisible(true);
    return () => {
      motion.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setTimeout(() => {
      if (step === steps.length - 1) setPlaying(false);
      else setStep(step + 1);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [step, playing, visible]);

  return (
    <section className="section walkthrough" ref={ref} aria-labelledby="how">
      <div className="wrap walk-grid">
        <div className="walk-heading">
          <p className="label eyebrow">Inside the app</p>
          <h2 id="how" className="h2">How creators get started.</h2>
        </div>
        <div className="walk-controls">
          {steps.map((s, i) => (
            <div className="walk-step" key={s.name}>
              <button aria-pressed={step === i} onClick={() => { setStep(i); setPlaying(false); }}>
                <span>0{i+1}</span>{s.name}
              </button>
              {i === step && <p>{s.text}</p>}
            </div>
          ))}
          <Link to="/influencers">Explore the influencer role <Arrow /></Link>
        </div>
        <div className="walk-preview">
          <div className="device" aria-hidden="true">
            <div className="status">9:41 <i /> 5G</div>
            <div key={step} className="screen">
              <div className="phone-brand"><img src={lavender ? "/brand/logo-mark-lavender.svg" : "/brand/logo-mark.svg"} alt="" width="34" height="17" /> CollabSkool</div>
              <strong>{steps[step].name}</strong>
              {step === 0 && ["User", "Influencer", "Brand", "Videographer"].map(role =>
                <div key={role} className={role === "Influencer" ? "option selected" : "option"}>{role}</div>)}
              {step === 1 && <>
                <span>Enter the OTP sent to your mobile.</span>
                <div className="option">+91 &nbsp; 98••• •••••</div>
                <div className="otp">● ● ● ● ● ●</div>
              </>}
              {step === 2 && <>
                <img className="demo-avatar" src="/editorial/fashion.webp" loading="lazy" alt="" />
                <b>Your portfolio</b>
                <span>Add your niche and city</span>
                <div className="option selected">Instagram connected</div>
              </>}
              {step === 3 && <>
                <div className="brief"><small>Paid campaign · Mumbai</small><b>Summer menu reel</b>
                  <p>Film the café’s new summer drinks for an Instagram reel.</p>
                  <span>1 reel &nbsp; · &nbsp; 3 stories</span>
                </div>
                <span>Sample brief</span>
              </>}
              <div className="phone-action">{["Continue", "Verify", "Explore campaigns", "Apply"][step]}</div>
            </div>
          </div>
          <button className="demo-play" onClick={() => {
            if (!playing && step === steps.length - 1) setStep(0);
            setPlaying(!playing);
          }}>{playing ? "Ⅱ  Pause" : "▶  Play"} sample demo</button>
        </div>
      </div>
    </section>
  );
}
