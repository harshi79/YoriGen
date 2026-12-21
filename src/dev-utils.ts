/**
 * Local developer utilities — no network, no storage.
 *
 * Every conversion runs in the page: UUIDs come from the platform's secure
 * random generator, hashes from the built-in Web Crypto, and the encodings
 * are pure text transforms. Nothing is uploaded, saved or verified.
 */

export type UtilKind = "uuid" | "base64" | "hash" | "key" | "jwt" | "url";

export interface UtilOutput {
  /** One result per line, ready to copy. */
  lines: string[];
  label: string;
}

function count(value: string): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100 ? parsed : 0;
}

function bytes(value: number): Uint8Array<ArrayBuffer> {
  const buffer = new Uint8Array(new ArrayBuffer(value));
  crypto.getRandomValues(buffer);
  return buffer;
}

const BASE62 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Lowercase hex of a digest, as used in API signatures and test fixtures. */
function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function utf8(value: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(value) as Uint8Array<ArrayBuffer>;
}

export async function generate(kind: UtilKind, amount: string, input: string): Promise<UtilOutput> {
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
      const length = [16, 24, 32, 64].includes(Number(amount)) ? Number(amount) : 32;
      return {
        label: `${size} key${size > 1 ? "s" : ""} · ${length} characters`,
        lines: Array.from({ length: size }, () =>
          [...bytes(length)].map((byte) => BASE62[byte % 62]).join(""),
        ),
      };
    }
    case "base64": {
      const text = input.trim();
      if (!text) throw new Error("Enter text to encode or decode.");
      if (text.length > 10_000)
        throw new Error("Keep the input under 10,000 characters.");
      if (/^[\w+/]+={0,2}$/.test(text) && !text.includes(" ")) {
        try {
          return { label: "Decoded", lines: [atob(text)] };
        } catch {
          /* Falls through to encode. */
        }
      }
      return { label: "Encoded", lines: [btoa(text)] };
    }
    case "url": {
      const text = input.trim();
      if (!text) throw new Error("Enter text to encode or decode.");
      if (!/%[0-9a-fA-F]{2}/.test(text))
        return { label: "Encoded", lines: [encodeURIComponent(text)] };
      try {
        return { label: "Decoded", lines: [decodeURIComponent(text)] };
      } catch {
        return { label: "Encoded", lines: [encodeURIComponent(text)] };
      }
    }
    case "hash": {
      const text = input;
      if (!text) throw new Error("Enter text to hash.");
      if (text.length > 10_000)
        throw new Error("Keep the input under 10,000 characters.");
      const algorithms = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
      const digests = await Promise.all(
        algorithms.map(async (algorithm) =>
          `${algorithm}: ${toHex(await crypto.subtle.digest(algorithm, utf8(text)))}`,
        ),
      );
      return { label: "Digests (hex)", lines: digests };
    }
    case "jwt": {
      const token = input.trim();
      if (!token) throw new Error("Paste a JWT to inspect.");
      const parts = token.split(".");
      if (parts.length !== 3 || parts.some((part) => !part))
        throw new Error("A JWT has three dot-separated sections: header.payload.signature.");
      const decode = (section: string): string => {
        const base64 = section.replaceAll("-", "+").replaceAll("_", "/");
        const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
        return JSON.stringify(JSON.parse(atob(padded)), null, 2);
      };
      return {
        label: "Decoded claims — never trust without verifying the signature",
        lines: [`header: ${decode(parts[0])}`, `payload: ${decode(parts[1])}`],
      };
    }
  }
}
