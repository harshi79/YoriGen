// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { devUtilsMarkup, mountDevUtilsPanel } from "./dev-utils-panel";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount() {
  document.body.innerHTML = devUtilsMarkup;
  const services = {
    icon: (name: string) => `<i data-lucide="${name}"></i>`,
    refreshIcons: vi.fn(),
    toast: vi.fn(),
    copy: vi.fn(async () => {}),
    isActive: () => true,
  };
  mountDevUtilsPanel(services);
  const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const pick = (kind: string) => $(`.util-card[data-util="${kind}"]`).click();
  const type = (value: string) => {
    const input = $<HTMLTextAreaElement>("#util-input");
    input.value = value;
    input.dispatchEvent(new Event("input"));
  };
  return { services, $, pick, type };
}

describe("dev utils panel", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("starts on UUIDs with a count and no text input", () => {
    const { $ } = mount();
    expect($('.util-card[data-util="uuid"]').getAttribute("aria-pressed")).toBe("true");
    expect($("#util-count-row").hidden).toBe(false);
    expect($("#util-input-row").hidden).toBe(true);
    expect($("#util-length-wrap").hidden).toBe(true);
  });

  it("shows the key length option only for API keys", () => {
    const { $, pick } = mount();
    pick("key");
    expect($("#util-length-wrap").hidden).toBe(false);
    pick("json");
    expect($("#util-count-row").hidden).toBe(true);
    expect($("#util-input-row").hidden).toBe(false);
  });

  it("renders one copyable row per result line", async () => {
    const { $, services } = mount();
    $("#utils-run").click();
    await flush();
    expect(document.querySelectorAll("#utils-output li")).toHaveLength(5);
    expect($<HTMLButtonElement>("#utils-copy").disabled).toBe(false);
    document.querySelector<HTMLButtonElement>(".utils-line-copy")!.click();
    expect(services.copy).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f-]{36}$/), "Line copied");
  });

  it("copies only the value of a labeled line", async () => {
    const { $, pick, type, services } = mount();
    pick("case");
    type("user id");
    $("#utils-run").click();
    await flush();
    expect($(".utils-key").textContent).toBe("camelCase");
    document.querySelector<HTMLButtonElement>(".utils-line-copy")!.click();
    expect(services.copy).toHaveBeenCalledWith("userId", "Line copied");
  });

  it("suggests the matching tool for pasted text and switches on request", async () => {
    const { $, pick, type } = mount();
    pick("base64");
    type('{"ok":true}');
    expect($("#util-detect").hidden).toBe(false);
    expect($("#util-detect-text").textContent).toContain("JSON");
    $("#util-detect-switch").click();
    await flush();
    expect($('.util-card[data-util="json"]').getAttribute("aria-pressed")).toBe("true");
    expect($("#utils-output").textContent).toContain('"ok": true');
  });

  it("feeds a single result back into the input", async () => {
    const { $, pick, type } = mount();
    pick("base64");
    type("hello");
    $("#utils-run").click();
    await flush();
    $("#utils-reuse").click();
    expect($<HTMLTextAreaElement>("#util-input").value).toBe("aGVsbG8=");
  });

  it("keeps a separate draft per tool", () => {
    const { $, pick, type } = mount();
    pick("json");
    type("[1]");
    pick("url");
    type("a b");
    pick("json");
    expect($<HTMLTextAreaElement>("#util-input").value).toBe("[1]");
  });

  it("shows errors inline and runs on Ctrl+Enter", async () => {
    const { $, pick, type } = mount();
    pick("json");
    type("{bad");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true }));
    await flush();
    expect($("#utils-error").hidden).toBe(false);
    expect($("#utils-error").textContent).toMatch(/Invalid JSON/);
  });
});
