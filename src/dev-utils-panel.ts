/**
 * Dev Utils panel — a fifth workspace tab with small local utilities.
 * Markup and wiring follow the same shape as the sorter panel.
 */
import { generate, type UtilKind } from "./dev-utils";

export interface DevUtilsPanelServices {
  icon: (name: string, cls?: string) => string;
  refreshIcons: () => void;
  toast: (message: string, kind?: "ok" | "error") => void;
  copy: (text: string, message: string) => Promise<void>;
  isActive: () => boolean;
}

const UTILS: { id: UtilKind; label: string; hint: string; needsInput: boolean; needsCount: boolean }[] = [
  { id: "uuid", label: "UUID v4", hint: "Random unique IDs for fixtures", needsInput: false, needsCount: true },
  { id: "key", label: "API keys", hint: "Random alphanumeric secrets", needsInput: false, needsCount: true },
  { id: "base64", label: "Base64", hint: "Encode or decode text", needsInput: true, needsCount: false },
  { id: "url", label: "URL encode", hint: "Percent-encode or decode", needsInput: true, needsCount: false },
  { id: "hash", label: "SHA hashes", hint: "SHA-1/256/384/512 of text", needsInput: true, needsCount: false },
  { id: "jwt", label: "JWT decode", hint: "Read header and claims", needsInput: true, needsCount: false },
];

export const devUtilsMarkup = `
<section id="panel-utils" role="tabpanel" aria-labelledby="tab-utils" tabindex="0" hidden>
  <div class="utils-layout">
    <section class="panel"><div class="panel-heading"><div><i data-lucide="wrench" aria-hidden="true"></i><h2>Pick a utility</h2></div><span class="tiny-badge" id="utils-badge">LOCAL</span></div>
      <div class="utils-grid" id="utils-grid">
        ${UTILS.map(
          (util) =>
            `<button type="button" class="util-card" data-util="${util.id}" aria-pressed="false"><strong>${util.label}</strong><span>${util.hint}</span></button>`,
        ).join("")}
      </div>
      <div class="field" id="util-count-row" hidden>
        <label for="util-count">How many</label>
        <div class="input-with-icon"><i data-lucide="hash" aria-hidden="true"></i><input id="util-count" type="number" min="1" max="100" value="5" inputmode="numeric" /><span class="input-end">1–100</span></div>
        <p class="hint">Keys use a 32-character length. Every value is random and generated on this page.</p>
      </div>
      <div class="field" id="util-input-row" hidden>
        <label for="util-input">Your text</label>
        <textarea id="util-input" rows="4" spellcheck="false" placeholder="Paste text here. It never leaves this page."></textarea>
        <p class="hint">Paste nothing sensitive you would not keep in this page — the result stays here too.</p>
      </div>
      <p id="utils-error" class="error" role="alert" hidden></p>
      <button class="generate-button" id="utils-run" type="button"><i data-lucide="wrench" aria-hidden="true"></i>Run locally<i data-lucide="arrow-right" aria-hidden="true"></i></button>
      <p class="lookup-service-note">Everything runs in your browser. Nothing is uploaded.</p>
    </section>
    <section class="panel" aria-labelledby="utils-result-title">
      <div class="panel-heading"><div><i data-lucide="braces" aria-hidden="true"></i><h2 id="utils-result-title">Result</h2></div><span class="tiny-badge" id="utils-label">READY</span></div>
      <div class="metadata-toolbar"><p id="utils-status" role="status" aria-live="polite">Choose a utility to begin</p><button type="button" class="subtle-button" id="utils-clear" aria-label="Clear utility result"><i data-lucide="trash-2" aria-hidden="true"></i><span>Clear</span></button></div>
      <div id="utils-content"></div>
      <div class="metadata-footer"><span id="utils-note">Results stay in this page.</span><div><button type="button" class="secondary-button" id="utils-copy" disabled><i data-lucide="copy" aria-hidden="true"></i>Copy result</button></div></div>
    </section>
  </div>
</section>`;

export function mountDevUtilsPanel(services: DevUtilsPanelServices): void {
  const { icon, refreshIcons, toast, copy } = services;
  const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  let active: UtilKind = "uuid";
  let result: string[] = [];
  let resultLabel = "";

  const meta = () => UTILS.find((util) => util.id === active)!;

  function renderEmpty() {
    $("#utils-content").innerHTML = `<div class="lookup-empty"><div class="lookup-symbol">${icon("wrench")}</div><span class="empty-eyebrow">SMALL TOOLS, ZERO SETUP</span><h3>Everyday developer helpers.</h3><p>UUIDs, keys, Base64, URL encoding, hashes and JWT reading — all generated on this page.</p><div class="empty-code"><span>$</span> origen.utils() <span class="cursor">▌</span></div><span class="lookup-empty-note">Nothing is sent until you choose Run.</span></div>`;
    refreshIcons();
  }

  function renderResult() {
    $("#utils-content").innerHTML = `<pre id="utils-output" tabindex="0" aria-label="Utility result"></pre>`;
    $("#utils-output").textContent = result.join("\n");
    $("#utils-label").textContent = resultLabel.toUpperCase();
  }

  function select(kind: UtilKind) {
    active = kind;
    const info = meta();
    for (const button of document.querySelectorAll<HTMLButtonElement>(".util-card")) {
      const selected = button.dataset.util === kind;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    $("#util-count-row").hidden = !info.needsCount;
    $("#util-input-row").hidden = !info.needsInput;
    $("#utils-status").textContent = `${info.label} selected`;
  }

  async function run() {
    const errorBox = $("#utils-error");
    errorBox.hidden = true;
    const info = meta();
    const amount = info.needsCount ? $<HTMLInputElement>("#util-count").value : "";
    const text = info.needsInput ? $<HTMLTextAreaElement>("#util-input").value : "";
    try {
      const output = await generate(active, amount, text);
      result = output.lines;
      resultLabel = output.label;
      renderResult();
      $("#utils-status").textContent = `${info.label} · ${output.label}`;
      const utilsCopy = $<HTMLButtonElement>("#utils-copy");
      utilsCopy.disabled = false;
      toast(`${output.label} — done locally`);
    } catch (error) {
      errorBox.textContent = (error as Error).message;
      errorBox.hidden = false;
    }
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>(".util-card"))
    button.addEventListener("click", () => select(button.dataset.util as UtilKind));

  $("#utils-run").addEventListener("click", () => void run());
  $("#utils-copy").addEventListener("click", () =>
    void copy(result.join("\n"), "Result copied"),
  );
  $("#utils-clear").addEventListener("click", () => {
    result = [];
    resultLabel = "";
    $<HTMLButtonElement>("#utils-copy").disabled = true;
    $("#utils-label").textContent = "READY";
    $("#utils-status").textContent = "Choose a utility to begin";
    renderEmpty();
  });

  select("uuid");
  renderEmpty();
  refreshIcons();
}
