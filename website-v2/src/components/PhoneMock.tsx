/** A phone drawn in HTML/CSS showing a CollabSkool creator card — no screenshots needed, always on-brand. */
export function PhoneMock() {
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-notch" />
      <div className="phone-screen">
        <p className="label phone-kicker">Creator profile</p>
        <div className="phone-profile">
          <div className="phone-avatar" />
          <div>
            <p className="phone-name">@yourhandle</p>
            <p className="label phone-verified">● Verified with Instagram</p>
          </div>
        </div>
        <div className="phone-stats">
          <div><b>Followers</b><span className="label">From Instagram</span></div>
          <div><b>Posts</b><span className="label">Live</span></div>
          <div><b>Reach</b><span className="label">Insights</span></div>
        </div>
        <div className="phone-card">
          <p className="label">New campaign</p>
          <p className="phone-card-title">Reel for a skincare launch</p>
          <div className="phone-card-row">
            <span className="label">2 deliverables</span>
            <span className="phone-pill">Apply</span>
          </div>
        </div>
        <div className="phone-card is-dim">
          <p className="label">Shoutout request</p>
          <p className="phone-card-title">Birthday wish for Ananya</p>
        </div>
      </div>
    </div>
  );
}
