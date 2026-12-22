/** CollabSkool logo: the mark and the name in one drawing, in a green for each theme.
 * The originals and the other sizes are described in MEDIA.md. */
export function Logo() {
  return (
    <span className="logo">
      <img src="/brand/logo-dark.svg" width="233" height="36" alt="CollabSkool" className="logo-on-dark" />
      <img src="/brand/logo.svg" width="233" height="36" alt="CollabSkool" className="logo-on-light" />
    </span>
  );
}
