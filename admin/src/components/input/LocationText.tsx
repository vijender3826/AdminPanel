"use client";

import React, { useEffect, useState } from "react";
import Text from "./Text";
import { Fetch } from "@/hooks/apiUtils";

type Suggestion = { name: string; aliases?: string[] };

const cache = new Map<string, Promise<Suggestion[]>>();

const load = (kind: "state" | "city", state: string) => {
  const url = kind === "state" ? "/api/location/suggest/states" : "/api/location/suggest/cities";
  const key = `${kind}|${state.toLowerCase()}`;
  let list = cache.get(key);
  if (!list) {
    list = Fetch<{ data?: Suggestion[] }>(url, state ? { state } : undefined, undefined, true, false)
      .then((res) => res?.data || [])
      .catch(() => {
        cache.delete(key);
        return [];
      });
    cache.set(key, list);
  }
  return list;
};

interface Props {
  field: React.ComponentProps<typeof Text>["field"];
  kind: "state" | "city";
  /** For a city: the state already chosen in the form. */
  state?: string;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/** Text box with State/City suggestions from the backend. Any other name can still be typed. */
const LocationText: React.FC<Props> = ({ field, kind, state = "", handleInputChange }) => {
  const [options, setOptions] = useState<Suggestion[]>([]);
  const listId = `${field.name}-suggestions`;
  const stateName = kind === "city" ? state.trim() : "";

  useEffect(() => {
    let active = true;
    // Wait until typing in the State box pauses.
    const timer = setTimeout(() => {
      load(kind, stateName).then((list) => active && setOptions(list));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [kind, stateName]);

  return (
    <>
      <Text field={field} handleInputChange={handleInputChange} list={listId} />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o.name} value={o.name}>
            {o.aliases?.join(", ")}
          </option>
        ))}
      </datalist>
    </>
  );
};

export default LocationText;
