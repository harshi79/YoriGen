/**
 * Local developer utilities — no network, no storage.
 *
 * Every conversion runs in the page: UUIDs come from the platform's secure
 * random generator, hashes from the built-in Web Crypto, and the encodings
 * are pure text transforms. Nothing is uploaded, saved or verified.
 */

export type UtilKind =
  | "uuid"
  | "key"
  | "base64"
  | "url"
  | "hash"
  | "jwt"
  | "json"
  | "time"
  | "case";

export interface UtilOutput {
  /** One result per line, ready to copy. */
  lines: string[];
  /** Lines read as "name: value"; copying a single line copies only the value. */
  labeled?: boolean;
  label: string;
}

export const KEY_LENGTHS = [16, 24, 32, 48, 64] as const;
const MAX_INPUT = 100_000;

function count(value: string): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100 ? parsed : 0;
}

const BASE62 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Rejection sampling keeps every base62 character equally likely. */
function randomKey(length: number): string {
  let out = "";
  const buffer = new Uint8Array(length * 2);
  while (out.length < length) {
    crypto.getRandomValues(buffer);
    for (const byte of buffer) {
      if (byte < 248) out += BASE62[byte % 62];
      if (out.length === length) break;
    }
  }
  return out;
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function utf8(value: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(value) as Uint8Array<ArrayBuffer>;
}

function encodeBase64(text: string): string {
  let binary = "";
  for (const byte of utf8(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Returns null when the input is not base64 of valid, printable UTF-8. */
function decodeBase64(text: string): string | null {
  const normal = text.replaceAll("-", "+").replaceAll("_", "/").replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normal)) return null;
  const padded = normal + "=".repeat((4 - (normal.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(binary, (char) => char.charCodeAt(0)),
    );
    // eslint-disable-next-line no-control-regex
    return /[\u0000-\u0008\u000E-\u001F\uFFFD]/.test(decoded) ? null : decoded;
  } catch {
    return null;
  }
}

function requireText(input: string, message: string): string {
  const text = input.trim();
  if (!text) throw new Error(message);
  if (text.length > MAX_INPUT) throw new Error("Keep the input under 100,000 characters.");
  return text;
}

function relative(ms: number, now = Date.now()): string {
  const diff = ms - now;
  const abs = Math.abs(diff);
  const units: [number, string][] = [
    [31_536_000_000, "year"],
    [2_592_000_000, "month"],
    [86_400_000, "day"],
    [3_600_000, "hour"],
    [60_000, "minute"],
    [1_000, "second"],
  ];
  for (const [size, name] of units) {
    if (abs >= size) {
      const value = Math.round(abs / size);
      const text = `${value} ${name}${value === 1 ? "" : "s"}`;
      return diff < 0 ? `${text} ago` : `in ${text}`;
    }
  }
  return "just now";
}

function parseTime(text: string): number {
  if (!text) return Date.now();
  if (/^-?\d+(\.\d+)?$/.test(text)) {
    const value = Number(text);
    const digits = text.replace(/^-/, "").split(".")[0].length;
    if (digits >= 16) return Math.round(value / 1000);
    return digits >= 12 ? value : value * 1000;
  }
  const parsed = Date.parse(text);
  if (Number.isNaN(parsed))
    throw new Error("Use a Unix timestamp (seconds or milliseconds) or a date like 2025-01-31T12:00:00Z.");
  return parsed;
}

function words(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function decodeJwtSection(section: string, name: string): Record<string, unknown> {
  const decoded = decodeBase64(section);
  if (decoded === null) throw new Error(`The JWT ${name} is not valid base64url.`);
  try {
    const value: unknown = JSON.parse(decoded);
    if (value && typeof value === "object" && !Array.isArray(value))
      return value as Record<string, unknown>;
  } catch {
    /* Reported below. */
  }
  throw new Error(`The JWT ${name} is not a JSON object.`);
}

export async function generate(
  kind: UtilKind,
  amount: string,
  input: string,
  keyLength = 32,
): Promise<UtilOutput> {
  const needsCount = kind === "uuid" || kind === "key";
  const size = needsCount ? count(amount) : 1;
  if (!size) throw new Error("Count must be a whole number between 1 and 100.");
  switch (kind) {
    case "uuid":
      return {
        label: `${size} UUID${size > 1 ? "s" : ""}`,
        lines: Array.from({ length: size }, () => crypto.randomUUID()),
      };
    case "key": {
      const length = (KEY_LENGTHS as readonly number[]).includes(keyLength) ? keyLength : 32;
      return {
        label: `${size} key${size > 1 ? "s" : ""} · ${length} characters`,
        lines: Array.from({ length: size }, () => randomKey(length)),
      };
    }
    case "base64": {
      const text = requireText(input, "Enter text to encode or decode.");
      const decoded = decodeBase64(text);
      return decoded === null
        ? { label: "Encoded", lines: [encodeBase64(text)] }
        : { label: "Decoded", lines: [decoded] };
    }
    case "url": {
      const text = requireText(input, "Enter text to encode or decode.");
      if (!/%[0-9a-fA-F]{2}/.test(text))
        return { label: "Encoded", lines: [encodeURIComponent(text)] };
      try {
        return { label: "Decoded", lines: [decodeURIComponent(text.replaceAll("+", " "))] };
      } catch {
        return { label: "Encoded", lines: [encodeURIComponent(text)] };
      }
    }
    case "hash": {
      if (!input) throw new Error("Enter text to hash.");
      if (input.length > MAX_INPUT) throw new Error("Keep the input under 100,000 characters.");
      const algorithms = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
      const digests = await Promise.all(
        algorithms.map(async (algorithm) =>
          `${algorithm}: ${toHex(await crypto.subtle.digest(algorithm, utf8(input)))}`,
        ),
      );
      return { label: "Digests (hex)", lines: digests, labeled: true };
    }
    case "jwt": {
      const token = requireText(input, "Paste a JWT to inspect.").replace(/^Bearer\s+/i, "");
      const parts = token.split(".");
      if (parts.length !== 3 || parts.slice(0, 2).some((part) => !part))
        throw new Error("A JWT has three dot-separated sections: header.payload.signature.");
      const header = decodeJwtSection(parts[0], "header");
      const payload = decodeJwtSection(parts[1], "payload");
      const lines = [
        `header: ${JSON.stringify(header, null, 2)}`,
        `payload: ${JSON.stringify(payload, null, 2)}`,
      ];
      const claims: [string, string][] = [
        ["iat", "issued"],
        ["nbf", "valid from"],
        ["exp", "expires"],
      ];
      for (const [claim, name] of claims) {
        const value = payload[claim];
        if (typeof value === "number") {
          const ms = value * 1000;
          lines.push(`${name}: ${new Date(ms).toISOString()} (${relative(ms)})`);
        }
      }
      const exp = payload.exp;
      const expired = typeof exp === "number" && exp * 1000 < Date.now();
      return {
        labeled: true,
        label: expired
          ? "Expired token — signature not verified"
          : "Decoded claims — signature not verified",
        lines,
      };
    }
    case "json": {
      const text = requireText(input, "Paste JSON to format.");
      let value: unknown;
      try {
        value = JSON.parse(text);
      } catch (error) {
        throw new Error(`Invalid JSON: ${(error as Error).message}`);
      }
      const pretty = JSON.stringify(value, null, 2);
      const isMinified = text === JSON.stringify(value);
      return isMinified
        ? { label: "Valid JSON · formatted", lines: [pretty] }
        : { label: "Valid JSON · minified", lines: [JSON.stringify(value)] };
    }
    case "time": {
      const ms = parseTime(input.trim());
      const date = new Date(ms);
      if (Number.isNaN(date.getTime())) throw new Error("That date is out of range.");
      return {
        labeled: true,
        label: input.trim() ? "Converted" : "Current time",
        lines: [
          `unix seconds: ${Math.floor(ms / 1000)}`,
          `unix ms: ${Math.round(ms)}`,
          `ISO 8601 (UTC): ${date.toISOString()}`,
          `local: ${date.toString()}`,
          `relative: ${relative(ms)}`,
        ],
      };
    }
    case "case": {
      const text = requireText(input, "Enter words or an identifier to convert.");
      const parts = words(text);
      if (!parts.length) throw new Error("Use letters or numbers to convert.");
      return {
        labeled: true,
        label: `${parts.length} word${parts.length > 1 ? "s" : ""}`,
        lines: [
          `camelCase: ${parts[0]}${parts.slice(1).map(capital).join("")}`,
          `PascalCase: ${parts.map(capital).join("")}`,
          `snake_case: ${parts.join("_")}`,
          `kebab-case: ${parts.join("-")}`,
          `CONSTANT_CASE: ${parts.join("_").toUpperCase()}`,
          `Title Case: ${parts.map(capital).join(" ")}`,
        ],
      };
    }
  }
}

/** Guesses which utility pasted text belongs to, for a one-tap switch. */
export function detect(input: string): UtilKind | null {
  const text = input.trim();
  if (!text || text.length > MAX_INPUT) return null;
  if (/^(Bearer\s+)?eyJ[\w-]*\.eyJ[\w-]*\.[\w-]*$/.test(text)) return "jwt";
  if (/^[[{]/.test(text)) {
    try {
      JSON.parse(text);
      return "json";
    } catch {
      return null;
    }
  }
  if (/^\d{10}(\d{3})?$/.test(text)) return "time";
  if (/%[0-9a-fA-F]{2}/.test(text) && !/\s/.test(text)) return "url";
  if (text.length >= 8 && text.length % 4 === 0 && decodeBase64(text) !== null && /[=+/]|\d/.test(text))
    return "base64";
  return null;
}
