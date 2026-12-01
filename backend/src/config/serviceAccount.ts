import path from "path";
import { existsSync, readFileSync } from "fs";

/**
 * Loads a Google service-account JSON from a base64 env value (preferred, works on serverless hosts)
 * or from a file path relative to the backend folder. Returns null when neither is available.
 */
export const loadServiceAccount = ({
  base64,
  filePath,
}: {
  base64?: string;
  filePath?: string;
}): Record<string, any> | null => {
  if (base64) {
    return JSON.parse(Buffer.from(base64, "base64").toString("utf-8"));
  }
  if (filePath) {
    const resolved = path.resolve(process.cwd(), filePath);
    if (existsSync(resolved)) return JSON.parse(readFileSync(resolved, "utf-8"));
  }
  return null;
};
