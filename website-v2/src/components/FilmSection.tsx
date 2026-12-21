import { useRef, useState } from "react";
import { PlayIcon } from "./Icons";
import { StoreLinks } from "./StoreLinks";

function pickSource() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  const small = connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? "") || window.innerWidth < 760;
  return `/video/tour-${small ? "540" : "1080"}.mp4`;
}

export function FilmSection() {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  function watch() {
    const player = video.current!;
    setFailed(false);
    dialog.current?.showModal();
    player.poster = "/video/tour.jpg";
    player.src = pickSource();
    player.play().catch(() => { /* Native controls stay available if playback needs another tap. */ });
  }
  function stop() {
    const player = video.current!;
    player.pause();
    player.removeAttribute("src");
    player.load();
  }
  return (
    <>
      <button className="watch" onClick={watch} aria-haspopup="dialog">
        <span><PlayIcon /></span> Watch how it works <small>0:24</small>
      </button>
      <dialog className="film-dialog" ref={dialog} onClose={stop} aria-labelledby="film-title"
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="dialog-body">
          <button className="close" aria-label="Close video" onClick={() => dialog.current?.close()}>×</button>
          <h2 id="film-title" className="h3">Inside CollabSkool</h2>
          <p className="muted">Illustrated walkthrough with a fictional brief and example amounts.</p>
          <video ref={video} playsInline controls preload="none" aria-label="Sample campaign walkthrough"
            onError={e => { if (e.currentTarget.hasAttribute("src")) setFailed(true); }}>
            <track src="/video/tour.vtt" kind="captions" srcLang="en" label="English" />
          </video>
          {failed && <p role="alert">Video unavailable. Read the walkthrough below.</p>}
          <details open={failed}>
            <summary>Read the walkthrough</summary>
            <p>Music plays. Choose a role and verify your mobile with an OTP. An influencer connects a
              professional Instagram account, checks a café’s campaign brief and applies to create a reel.
              The brand selects a creator and books a videographer. After delivery, the example shows a payment
              in the creator’s wallet. The film ends with the Google Play and App Store options.</p>
          </details>
          <StoreLinks placement="film" />
        </div>
      </dialog>
    </>
  );
}
