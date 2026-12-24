function inSeason() {
  if (typeof window === "undefined") return false;
  const q = /[?&]xmas=(on|off)/.exec(location.search);
  if (q) return q[1] === "on";
  const now = new Date(), month = now.getMonth(), day = now.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

/** The Christmas look switches itself on for 1 December to 6 January. Preview any day with ?xmas=on or ?xmas=off. */
export const XMAS = inSeason();
