/** The header switches to the standalone symbol when navigation collapses. */
export function Logo({ compactOnMobile = false }: { compactOnMobile?: boolean }) {
  return (
    <span className="logo">
      {(["light", "dark"] as const).map(theme => (
        <picture key={theme} className={`logo-on-${theme}`}>
          {compactOnMobile && (
            <source media="(max-width: 1020px)" width="68" height="34"
              srcSet={theme === "dark" ? "/brand/logo-mark.svg" : "/brand/logo-mark-light.svg"} />
          )}
          <img src={theme === "dark" ? "/brand/logo-dark.svg" : "/brand/logo.svg"}
            width="233" height="36" alt="CollabSkool" />
        </picture>
      ))}
    </span>
  );
}
