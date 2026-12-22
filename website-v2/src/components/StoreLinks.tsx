import { useId, useRef, useState } from "react";
import { APP_STORE_URL, appLink } from "../content";
import { Arrow } from "./Icons";

export function StoreLinks({ placement, scan = false }: { placement: string; scan?: boolean }) {
  return (
    <div className={scan ? "stores scan" : "stores"}>
      <a href={appLink(placement)} rel="noreferrer" target="_blank" className="store play">
        {scan && <img src="/brand/google-qr.png" alt="" width="140" height="140" />}
        <span className="store-label">
          <svg aria-hidden="true" viewBox="0 0 24 26">
            <path fill="#00bafa" d="M1 1 13 13 1 25Z" />
            <path fill="#00d88a" d="M1 1Q2 0 4 1L18 9 13 14Z" />
            <path fill="#ff4558" d="M1 25Q2 26 4 25L18 17 13 12Z" />
            <path fill="#ffce42" d="m13 13 4.4-4.4 5.2 3q1.9 1.4 0 2.8l-5.2 3Z" />
          </svg>
          <span><small>Get it on</small>Google Play</span>
        </span>
      </a>
      <a href={APP_STORE_URL} rel="noreferrer" target="_blank" className="store apple">
        {scan && <img src="/brand/apple-qr.png" alt="" width="140" height="140" />}
        <span className="store-label">
          <svg aria-hidden="true" viewBox="0 0 24 26" fill="currentColor">
            <path d="M16.7 1c.2 2.7-1.9 5.5-4.8 5.4C11.7 3.8 14.2 1.2 16.7 1ZM20.9 9a5.5 5.5 0 0 0 1 10c-.5 1.6-2.8 5.9-5.1 6-1.5 0-2.1-1-4.4-1s-3 1-4.4 1C5.2 25 2 19 2 14c0-4 2.4-7.2 6-7.2 1.9 0 3.2 1.1 4.3 1.1s3-1.3 4.9-1.2c1.7.1 3 .8 3.7 2.3Z" />
          </svg>
          <span><small>Download on the</small>App Store</span>
        </span>
      </a>
    </div>
  );
}

export function GetApp({ className = "header-cta" }: { className?: string }) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [role, setRole] = useState("Influencer");
  return (
    <>
      <button type="button" className={`btn btn-accent ${className}`} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Get the app <Arrow />
      </button>
      <dialog ref={dialog} className="store-dialog" aria-labelledby={title}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="dialog-body">
          <button className="close" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
          <h2 id={title} className="h2">Get CollabSkool</h2>
          <p className="role-label">Choose your role</p>
          <div className="role-options" role="group" aria-label="Choose your role">
            {["Influencer", "Brand", "Videographer", "User"].map((option) => (
              <button key={option} type="button" aria-pressed={role === option} onClick={() => setRole(option)}>{option}</button>
            ))}
          </div>
          <p className="muted">Download the app and select {role} during sign-up.</p>
          <p className="muted"><span className="qr-help">Scan with your phone or </span>choose your app store.</p>
          <StoreLinks placement="header" scan />
        </div>
      </dialog>
    </>
  );
}
