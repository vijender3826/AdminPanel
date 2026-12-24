import { useSyncExternalStore } from "react";

const never = () => () => {};

/** `atBuild` in the prerendered HTML and while React takes it over, then `value`. For things only the browser knows. */
export function useClientValue<T>(value: T, atBuild: T): T {
  return useSyncExternalStore(never, () => value, () => atBuild);
}
