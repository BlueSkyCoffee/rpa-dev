import { randomInt } from "crypto";

export const sleep = async (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const pickRandomInt = (min: number, max: number): number => {
  if (max <= min) return min;
  return randomInt(min, max + 1);
};

export const interpolate = (
  input: string,
  vars: Record<string, unknown>,
): string => {
  return input.replace(/\$\{([^}]+)\}/g, (_, key) => {
    const value = vars[key.trim()];
    if (value === undefined || value === null) return "";
    return String(value);
  });
};

export const normalizeTruthy = (value: unknown): boolean => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return false;
    return trimmed !== "0" && trimmed.toLowerCase() !== "false";
  }
  return Boolean(value);
};

export const toNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
};
