const SENSITIVE_KEYS = /password|passwd|secret|token|otp|key|authorization|cookie|credit|card/i;

export function redactSensitive<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map(redactSensitive) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.test(k) ? "[REDACTED]" : redactSensitive(v);
  }
  return out as T;
}

export function diffObjects(
  oldVal: Record<string, unknown> | null,
  newVal: Record<string, unknown> | null
): { changedKeys: string[]; oldClean: Record<string, unknown>; newClean: Record<string, unknown> } {
  const o = redactSensitive(oldVal ?? {});
  const n = redactSensitive(newVal ?? {});
  const keys = Array.from(new Set([...Object.keys(o), ...Object.keys(n)]));
  const changedKeys = keys.filter((k) => JSON.stringify(o[k]) !== JSON.stringify(n[k]));
  return { changedKeys, oldClean: o, newClean: n };
}
