// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { $, bootShell, flush, typeInto } from "../test-support";

const click = (selector: string) => $<HTMLButtonElement>(selector).click();
const pick = (kind: string) => click(`#utils-picker [data-util="${kind}"]`);
const rows = () => document.querySelectorAll("#utils-output .utils-row");

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("network disabled in tests"))));
});
afterEach(() => vi.unstubAllGlobals());

describe("Dev Utils tool", () => {
  it("is a bottom-navigation tab that works offline", () => {
    bootShell({ hash: "#/utils", online: false });
    expect($("#app-title").textContent).toBe("Dev Utils");
    expect(document.querySelector('.bottom-nav [data-tool="utils"]')).toBeTruthy();
    expect(document.querySelectorAll("#utils-picker .chip-btn")).toHaveLength(9);
  });

  it("generates UUIDs and copies a single line", async () => {
    const { platform } = bootShell({ hash: "#/utils" });
    expect($("#utils-result .state-empty")).toBeTruthy();
    click("#utils-run");
    await flush();
    expect(rows()).toHaveLength(5);
    click('[aria-label="Copy line 1"]');
    await flush();
    expect(platform.clipboard.write.mock.calls.at(-1)?.[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("uses the chosen key length and shows it only for keys", async () => {
    bootShell({ hash: "#/utils" });
    expect($("#utils-length").hidden).toBe(true);
    pick("key");
    expect($("#utils-length").hidden).toBe(false);
    const length = $<HTMLSelectElement>("#utils-length");
    length.value = "64";
    typeInto($<HTMLInputElement>("#utils-count"), "2");
    click("#utils-run");
    await flush();
    expect(rows()).toHaveLength(2);
    expect($("#utils-output code").textContent).toMatch(/^[A-Za-z0-9]{64}$/);
  });

  it("copies only the value of labeled lines", async () => {
    const { platform } = bootShell({ hash: "#/utils" });
    pick("case");
    typeInto($<HTMLTextAreaElement>("#utils-input"), "user id");
    click("#utils-run");
    await flush();
    expect($(".utils-key").textContent).toBe("camelCase");
    click('[aria-label="Copy line 1"]');
    await flush();
    expect(platform.clipboard.write.mock.calls.at(-1)?.[0]).toBe("userId");
  });

  it("suggests the right utility for pasted text", async () => {
    bootShell({ hash: "#/utils" });
    pick("base64");
    typeInto($<HTMLTextAreaElement>("#utils-input"), '{"ok":true}');
    expect($("#utils-detect").hidden).toBe(false);
    expect($("#utils-detect-text").textContent).toContain("JSON");
    click("#utils-detect-switch");
    await flush();
    expect($('#utils-picker [data-util="json"]').getAttribute("aria-pressed")).toBe("true");
    expect($("#utils-output").textContent).toContain('"ok": true');
  });

  it("chains a result back into the input and keeps drafts per utility", async () => {
    bootShell({ hash: "#/utils" });
    pick("base64");
    typeInto($<HTMLTextAreaElement>("#utils-input"), "hello");
    click("#utils-run");
    await flush();
    click("#utils-reuse");
    expect($<HTMLTextAreaElement>("#utils-input").value).toBe("aGVsbG8=");
    pick("url");
    expect($<HTMLTextAreaElement>("#utils-input").value).toBe("");
    pick("base64");
    expect($<HTMLTextAreaElement>("#utils-input").value).toBe("aGVsbG8=");
  });

  it("shows errors on the field and clears the result", async () => {
    bootShell({ hash: "#/utils" });
    pick("json");
    typeInto($<HTMLTextAreaElement>("#utils-input"), "{bad");
    click("#utils-run");
    await flush();
    expect($("#utils-input-error").textContent).toMatch(/Invalid JSON/);
    expect($("#utils-input").getAttribute("aria-invalid")).toBe("true");
    pick("uuid");
    typeInto($<HTMLInputElement>("#utils-count"), "0");
    click("#utils-run");
    await flush();
    expect($("#utils-count-error").textContent).toMatch(/between 1 and 100/);
    typeInto($<HTMLInputElement>("#utils-count"), "1");
    click("#utils-run");
    await flush();
    click('[aria-label="Clear result"]');
    expect($("#utils-result .state-empty")).toBeTruthy();
  });
});
