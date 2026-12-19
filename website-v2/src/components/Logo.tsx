/** CollabSkool logo — the same CS mark the admin panel and app use (public/brand/logo-mark.png). */
export function Mark({ size = 40 }: { size?: number }) {
  // Two versions: the original (white highlights) for dark surfaces, a darkened one for the light theme.
  return (
    <>
      <img src="/brand/logo-mark.png" width={size} height={size} alt="" className="logo-mark logo-on-dark" />
      <img src="/brand/logo-mark-light.png" width={size} height={size} alt="" className="logo-mark logo-on-light" />
    </>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <Mark />
      <span className="logo-word">
        Collab<span>Skool</span>
      </span>
    </span>
  );
}
