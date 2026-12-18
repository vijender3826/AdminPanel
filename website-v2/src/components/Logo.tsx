/** CollabSkool logo — the same CS mark the admin panel and app use (public/brand/logo-mark.png). */
export function Mark({ size = 40 }: { size?: number }) {
  return <img src="/brand/logo-mark.png" width={size} height={size} alt="" className="logo-mark" />;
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
