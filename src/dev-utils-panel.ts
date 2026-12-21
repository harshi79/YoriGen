/**
 * Dev Utils panel — a workspace tab with small local utilities.
 * Markup and wiring follow the same shape as the sorter panel.
 */
import { detect, generate, KEY_LENGTHS, type UtilKind } from "./dev-utils";

export interface DevUtilsPanelServices {
  icon: (name: string, cls?: string) => string;
  refreshIcons: () => void;
  toast: (message: string, kind?: "ok" | "error") => void;
  copy: (text: string, message: string) => Promise<void>;
  isActive: () => boolean;
}

interface UtilInfo {
  id: UtilKind;
  label: string;
  icon: string;
  hint: string;
  input?: { label: string; placeholder: string; optional?: boolean };
  needsCount?: boolean;
}

const UTILS: UtilInfo[] = [
  { id: "uuid", label: "UUID", icon: "fingerprint", hint: "Random v4 UUIDs for fixtures and primary keys.", needsCount: true },
  { id: "key", label: "API key", icon: "key-round", hint: "Unbiased base62 secrets from the secure random generator.", needsCount: true },
  { id: "json", label: "JSON", icon: "braces", hint: "Validate, then format or minify. Errors point at the problem.", input: { label: "JSON", placeholder: '{"id": 1, "ok": true}' } },
  { id: "jwt", label: "JWT", icon: "shield-check", hint: "Read header, claims and expiry. The signature is never checked.", input: { label: "Token", placeholder: "eyJhbGciOi... (a Bearer prefix is fine)" } },
  { id: "base64", label: "Base64", icon: "binary", hint: "Encodes text, or decodes valid Base64 and Base64url. Unicode-safe.", input: { label: "Text or Base64", placeholder: "Hello, world" } },
  { id: "url", label: "URL", icon: "link-2", hint: "Percent-encodes text, or decodes anything with %xx escapes.", input: { label: "Text or encoded URL", placeholder: "a b&c=d" } },
  { id: "hash", label: "SHA", icon: "hash", hint: "SHA-1, 256, 384 and 512 digests in hex.", input: { label: "Text to hash", placeholder: "abc" } },
  { id: "time", label: "Time", icon: "clock-3", hint: "Unix seconds or ms to dates and back. Leave empty for now.", input: { label: "Timestamp or date", placeholder: "1735689600 or 2025-01-01T00:00:00Z", optional: true } },
  { id: "case", label: "Case", icon: "case-sensitive", hint: "camelCase, snake_case, kebab-case and more from any identifier.", input: { label: "Words or identifier", placeholder: "user account id" } },
];

const MODIFIER = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform) ? "⌘" : "Ctrl";

export const devUtilsMarkup = `
<section id="panel-utils" role="tabpanel" aria-labelledby="tab-utils" tabindex="0" hidden>
  <div class="utils-layout">
    <section class="panel"><div class="panel-heading"><div><i data-lucide="wrench" aria-hidden="true"></i><h2>Pick a utility</h2></div><span class="tiny-badge" id="utils-badge">${UTILS.length} TOOLS</span></div>
      <div class="utils-grid" id="utils-grid" role="group" aria-label="Utilities">
        ${UTILS.map(
          (util, index) =>
            `<button type="button" class="util-card" data-util="${util.id}" aria-pressed="false" style="--i:${index}"><i data-lucide="${util.icon}" aria-hidden="true"></i><strong>${util.label}</strong></button>`,
        ).join("")}
      </div>
      <p class="util-hint" id="util-hint" aria-live="polite"></p>
      <div class="field" id="util-count-row" hidden>
        <label for="util-count">How many</label>
        <div class="util-count-grid">
          <div class="input-with-icon"><i data-lucide="hash" aria-hidden="true"></i><input id="util-count" type="number" min="1" max="100" value="5" inputmode="numeric" /><span class="input-end">1–100</span></div>
          <div class="select-wrap no-icon" id="util-length-wrap" hidden><select id="util-length" aria-label="Key length">${KEY_LENGTHS.map((length) => `<option value="${length}"${length === 32 ? " selected" : ""}>${length} chars</option>`).join("")}</select><i data-lucide="chevron-down" aria-hidden="true"></i></div>
        </div>
      </div>
      <div class="field" id="util-input-row" hidden>
        <label for="util-input" id="util-input-label">Your text</label>
        <textarea id="util-input" rows="5" spellcheck="false" autocomplete="off"></textarea>
        <div class="util-detect" id="util-detect" hidden><i data-lucide="sparkles" aria-hidden="true"></i><span id="util-detect-text"></span><button type="button" class="subtle-button" id="util-detect-switch">Switch</button></div>
        <p class="hint"><span id="util-input-size">0 characters</span> · <kbd>${MODIFIER}</kbd> + <kbd>Enter</kbd> runs it</p>
      </div>
      <p id="utils-error" class="error" role="alert" hidden></p>
      <button class="generate-button" id="utils-run" type="button"><i data-lucide="play" aria-hidden="true"></i><span id="utils-run-label">Run locally</span><i data-lucide="arrow-right" aria-hidden="true"></i></button>
      <p class="lookup-service-note">Everything runs in your browser. Nothing is uploaded.</p>
    </section>
    <section class="panel" aria-labelledby="utils-result-title">
      <div class="panel-heading"><div><i data-lucide="terminal" aria-hidden="true"></i><h2 id="utils-result-title">Result</h2></div><span class="tiny-badge" id="utils-label">READY</span></div>
      <div class="metadata-toolbar"><p id="utils-status" role="status" aria-live="polite">Choose a utility to begin</p><button type="button" class="subtle-button" id="utils-clear" aria-label="Clear utility result"><i data-lucide="trash-2" aria-hidden="true"></i><span>Clear</span></button></div>
      <div id="utils-content"></div>
      <div class="metadata-footer"><span id="utils-note">Results stay in this page.</span><div><button type="button" class="subtle-button" id="utils-reuse" disabled title="Send the result back into the input"><i data-lucide="corner-up-left" aria-hidden="true"></i><span>Use as input</span></button><button type="button" class="secondary-button" id="utils-copy" disabled><i data-lucide="copy" aria-hidden="true"></i>Copy result</button></div></div>
    </section>
  </div>
</section>`;

const LABELED_LINE = /^([^:\n]+): ([\s\S]*)$/;

export function mountDevUtilsPanel(services: DevUtilsPanelServices): void {
  const { icon, refreshIcons, toast, copy, isActive } = services;
  const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const input = $<HTMLTextAreaElement>("#util-input");
  const drafts = new Map<UtilKind, string>();
  let active: UtilKind = "uuid";
  let suggestion: UtilKind | null = null;
  let result: string[] = [];
  let labeled = false;
  let running = false;

  const meta = (kind = active) => UTILS.find((util) => util.id === kind)!;

  function renderEmpty() {
    $("#utils-content").innerHTML = `<div class="lookup-empty"><div class="lookup-symbol">${icon("wrench")}</div><span class="empty-eyebrow">SMALL TOOLS, ZERO SETUP</span><h3>Everyday developer helpers.</h3><p>IDs, keys, JSON, JWTs, encodings, hashes, timestamps and naming cases. All of it runs on this page.</p><div class="empty-code"><span>$</span> origen.utils() <span class="cursor">▌</span></div><span class="lookup-empty-note">Paste into the input and ORIGEN suggests the right tool.</span></div>`;
    refreshIcons();
  }

  function valueOf(line: string): string {
    const match = labeled ? LABELED_LINE.exec(line) : null;
    return match ? match[2] : line;
  }

  function renderResult(label: string) {
    const list = document.createElement("ol");
    list.id = "utils-output";
    list.className = "utils-output";
    list.setAttribute("aria-label", "Utility result");
    result.forEach((line, index) => {
      const item = document.createElement("li");
      item.style.setProperty("--i", String(Math.min(index, 12)));
      const match = labeled ? LABELED_LINE.exec(line) : null;
      const body = document.createElement("div");
      body.className = "utils-line";
      if (match) {
        const key = document.createElement("span");
        key.className = "utils-key";
        key.textContent = match[1];
        const value = document.createElement("code");
        value.textContent = match[2];
        body.append(key, value);
      } else {
        const value = document.createElement("code");
        value.textContent = line;
        body.append(value);
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "utils-line-copy";
      button.dataset.index = String(index);
      button.setAttribute("aria-label", `Copy line ${index + 1}`);
      button.innerHTML = icon("copy");
      item.append(body, button);
      list.append(item);
    });
    $("#utils-content").replaceChildren(list);
    $("#utils-label").textContent = label.split(" ")[0].toUpperCase();
    refreshIcons();
  }

  function updateSize() {
    const length = input.value.length;
    $("#util-input-size").textContent = `${length.toLocaleString()} character${length === 1 ? "" : "s"}`;
  }

  function updateDetect() {
    const guess = meta().input ? detect(input.value) : null;
    suggestion = guess && guess !== active ? guess : null;
    $("#util-detect").hidden = !suggestion;
    if (suggestion) $("#util-detect-text").textContent = `Looks like ${meta(suggestion).label}`;
  }

  function select(kind: UtilKind, focus = false) {
    if (meta().input) drafts.set(active, input.value);
    active = kind;
    const info = meta();
    for (const button of document.querySelectorAll<HTMLButtonElement>(".util-card")) {
      const selected = button.dataset.util === kind;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    $("#util-hint").textContent = info.hint;
    $("#util-count-row").hidden = !info.needsCount;
    $("#util-length-wrap").hidden = kind !== "key";
    $("#util-input-row").hidden = !info.input;
    $("#utils-error").hidden = true;
    $("#utils-run-label").textContent = info.needsCount ? `Generate ${info.label}s` : `Run ${info.label}`;
    if (info.input) {
      $("#util-input-label").textContent = info.input.optional ? `${info.input.label} (optional)` : info.input.label;
      input.placeholder = info.input.placeholder;
      if (drafts.has(kind)) input.value = drafts.get(kind)!;
      updateSize();
      updateDetect();
      if (focus) input.focus();
    }
    $("#utils-status").textContent = `${info.label} selected`;
  }

  async function run() {
    if (running) return;
    const errorBox = $("#utils-error");
    errorBox.hidden = true;
    const info = meta();
    const amount = info.needsCount ? $<HTMLInputElement>("#util-count").value : "";
    const text = info.input ? input.value : "";
    const length = Number($<HTMLSelectElement>("#util-length").value);
    running = true;
    try {
      const output = await generate(active, amount, text, length);
      result = output.lines;
      labeled = Boolean(output.labeled);
      renderResult(output.label);
      $("#utils-status").textContent = `${info.label} · ${output.label}`;
      $<HTMLButtonElement>("#utils-copy").disabled = false;
      $<HTMLButtonElement>("#utils-reuse").disabled = !info.input || result.length !== 1 || labeled;
      toast(`${output.label}. Done locally`);
    } catch (error) {
      errorBox.textContent = (error as Error).message;
      errorBox.hidden = false;
      if (info.input) input.focus();
    } finally {
      running = false;
    }
  }

  function reset() {
    result = [];
    $<HTMLButtonElement>("#utils-copy").disabled = true;
    $<HTMLButtonElement>("#utils-reuse").disabled = true;
    $("#utils-label").textContent = "READY";
    $("#utils-status").textContent = "Choose a utility to begin";
    renderEmpty();
  }

  $("#utils-grid").addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".util-card");
    if (button) select(button.dataset.util as UtilKind, true);
  });
  $("#utils-grid").addEventListener("keydown", (event) => {
    const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"];
    if (!keys.includes(event.key)) return;
    const cards = [...document.querySelectorAll<HTMLButtonElement>(".util-card")];
    const current = cards.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    event.preventDefault();
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[event.key]!;
    cards[(current + step + cards.length) % cards.length].focus();
  });

  input.addEventListener("input", () => {
    updateSize();
    updateDetect();
  });
  $("#util-detect-switch").addEventListener("click", () => {
    if (!suggestion) return;
    const text = input.value;
    select(suggestion);
    input.value = text;
    updateSize();
    updateDetect();
    void run();
  });

  $("#utils-run").addEventListener("click", () => void run());
  $("#utils-content").addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".utils-line-copy");
    if (!button) return;
    void copy(valueOf(result[Number(button.dataset.index)]), "Line copied");
    button.classList.remove("copied");
    void button.offsetWidth;
    button.classList.add("copied");
  });
  $("#utils-copy").addEventListener("click", () =>
    void copy(result.join("\n"), "Result copied"),
  );
  $("#utils-reuse").addEventListener("click", () => {
    if (result.length !== 1) return;
    input.value = valueOf(result[0]);
    updateSize();
    updateDetect();
    input.focus();
  });
  $("#utils-clear").addEventListener("click", reset);

  document.addEventListener("keydown", (event) => {
    if (!isActive() || event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    void run();
  });

  select("uuid");
  renderEmpty();
  refreshIcons();
}
