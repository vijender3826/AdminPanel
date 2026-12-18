/** CollabSkool mark: two linked rings — two sides meeting in one collab. Porcelain + Ember on dark, Carbon + Ember on light. */
export function Mark({ size = 36, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const first = tone === "dark" ? "#F7F6F2" : "#101010";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="24" cy="32" r="15" fill="none" stroke={first} strokeWidth="8" />
      <path d="M40 17a15 15 0 1 1 0 30a15 15 0 1 1 0-30" fill="none" stroke="#FF4B1C" strokeWidth="8" />
      {/* the link: redraw the left ring over the ember ring at the top crossing */}
      <path d="M29 17.86A15 15 0 0 1 36.1 23.2" fill="none" stroke={first} strokeWidth="8" />
    </svg>
  );
}

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <span className="logo">
      <Mark tone={tone} />
      <span className="logo-word">
        collab<span>skool</span>
      </span>
    </span>
  );
}
