export const resolveUploadValue = (input: any): string | undefined => {
  if (input === undefined || input === null) return undefined;
  if (Array.isArray(input)) {
    const first = input[0];
    if (!first) return undefined;
    if (typeof first === "string") return first;
    if (typeof first === "object") {
      if ("url" in first) return (first as any).url ?? "";
      if ("location" in first) return (first as any).location ?? "";
      if ("path" in first) return (first as any).path ?? "";
    }
    return undefined;
  }
  if (typeof input === "object") {
    if ("url" in input) return (input as any).url ?? "";
    if ("location" in input) return (input as any).location ?? "";
    if ("path" in input) return (input as any).path ?? "";
  }
  if (typeof input === "string") return input.trim();
  return undefined;
};

export const setNestedValue = (
  target: Record<string, any>,
  path: string,
  value: any
) => {
  const parts = path.split(".");
  let current = target;
  parts.forEach((part, index) => {
    if (index === parts.length - 1) {
      current[part] = value;
      return;
    }
    if (!current[part] || typeof current[part] !== "object") {
      current[part] = {};
    }
    current = current[part];
  });
};

export const normalizePolicyPayload = (body: Record<string, any>) => {
  const normalized: Record<string, any> = {};

  Object.entries(body || {}).forEach(([key, value]) => {
    if (key === "image") {
      const image = resolveUploadValue(value);
      if (image) normalized.image = image;
      return;
    }

    if (key.includes(".")) {
      setNestedValue(normalized, key, value);
      return;
    }

    normalized[key] = value;
  });

  if (typeof normalized.status === "string") {
    normalized.status = normalized.status.toUpperCase();
    normalized.isActive = normalized.status === "ACTIVE";
  } else if (typeof normalized.isActive === "boolean") {
    normalized.status = normalized.isActive ? "ACTIVE" : "INACTIVE";
  }

  return normalized;
};

export const normalizePolicyRecord = (record: any) => {
  if (!record) return record;
  const policy =
    typeof record.toObject === "function" ? record.toObject() : { ...record };

  if (!policy.status) {
    policy.status = policy.isActive ? "ACTIVE" : "INACTIVE";
  }
  if (typeof policy.isActive !== "boolean") {
    policy.isActive = policy.status === "ACTIVE";
  }
  if (Array.isArray(policy.image)) {
    policy.image = resolveUploadValue(policy.image);
  }

  return policy;
};
