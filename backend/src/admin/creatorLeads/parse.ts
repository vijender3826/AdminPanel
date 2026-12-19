export const MAX_CSV_LENGTH = 512_000;

function csvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false, closed = false;
  const finishField = () => { row.push(field); field = ""; closed = false; };
  const finishRow = () => { finishField(); if (row.some(Boolean)) rows.push(row); row = []; };
  const csv = input.replace(/^\uFEFF/, "");
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (csv[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === ",") finishField();
    else if (c === "\r" || c === "\n") {
      if (c === "\r" && csv[i + 1] === "\n") i++;
      finishRow();
    } else if (closed) throw new Error("Unexpected text after a quoted CSV field.");
    else if (c === '"' && field === "") quoted = true;
    else if (c === '"') throw new Error("Unexpected quote in CSV field.");
    else field += c;
  }
  if (quoted) throw new Error("Unclosed CSV quote.");
  finishRow();
  return rows;
}

function https(raw: string): string {
  // Some exports append notes after the URL ("<url> ; rewritten summary of ..."): keep only the first token.
  const value = (raw || "").trim().split(/\s+/)[0] ?? "";
  if (!value || value.length > 2048) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port ? url.href : "";
  } catch { return ""; }
}

export function parseCreatorLeads(csv: unknown) {
  if (typeof csv !== "string" || !csv.length || csv.length > MAX_CSV_LENGTH)
    throw new Error("Select a CSV smaller than 512 KB.");
  const [header = [], ...rows] = csvRows(csv);
  const keys = header.map((key) => key.trim().toLowerCase());
  if (new Set(keys).size !== keys.length ||
    !["username", "profile_url", "source_url", "niche"].every((key) => keys.includes(key)))
    throw new Error("CSV requires unique headers including username, profile_url, source_url and niche.");
  if (!rows.length || rows.length > 500) throw new Error("Import between 1 and 500 rows at a time.");
  const records = new Map<string, {
    username: string; fullName: string; profileUrl: string; sourceUrl: string;
    profileImageUrl: string; profileImageSourceUrl: string; niche: string;
    city: string; state: string; followersReported: string; status: "unverified";
  }>();
  rows.forEach((row, index) => {
    const get = (key: string) => (row[keys.indexOf(key)] ?? "").trim();
    const username = get("username").replace(/^@/, "").toLowerCase();
    const profileUrl = https(get("profile_url"));
    const sourceUrl = https(get("source_url"));
    if (row.length !== keys.length || !/^[a-z0-9._]{1,30}$/.test(username) ||
      !new RegExp("^https://(?:www\\.)?instagram\\.com/" + username.replace(/\./g, "\\.") + "/?$", "i").test(profileUrl) ||
      !sourceUrl || !get("niche"))
      throw new Error("Invalid creator details on data row " + (index + 1) + ".");
    if (records.has(username)) return;
    const image = https(get("profile_image_url"));
    const imageSource = https(get("profile_image_source_url"));
    records.set(username, {
      username, fullName: get("full_name").slice(0, 160), profileUrl, sourceUrl,
      profileImageUrl: image && imageSource ? image : "",
      profileImageSourceUrl: image && imageSource ? imageSource : "",
      niche: get("niche").slice(0, 220), city: get("city").slice(0, 100), state: get("state").slice(0, 100),
      followersReported: get("source_reported_followers").slice(0, 60), status: "unverified",
    });
  });
  return { records: [...records.values()], duplicates: rows.length - records.size };
}

