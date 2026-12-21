/**
 * Dev Utils — mobile screen for the nine local developer helpers.
 *
 * All conversions come from the shared src/dev-utils.ts, so the web and
 * Android apps give identical results. Nothing is uploaded or saved.
 */
import { Copy, CornerUpLeft, Play, ShieldCheck, Sparkles, Trash2, Wrench } from "lucide";
import { detect, generate, KEY_LENGTHS, type UtilKind, type UtilOutput } from "../../dev-utils";
import type { ToolContext } from "../core/context";
import type { ToolDefinition, ToolScreen } from "../core/registry";
import { button, card, emptyState, field, iconButton, selectControl } from "../ui/components";
import { h, icon, replace, scrollBehavior } from "../ui/dom";

interface UtilInfo {
  id: UtilKind;
  label: string;
  hint: string;
  input?: { label: string; placeholder: string; optional?: boolean };
  needsCount?: boolean;
}

export const MOBILE_UTILS: readonly UtilInfo[] = [
  { id: "uuid", label: "UUID", hint: "Random v4 UUIDs for fixtures and primary keys.", needsCount: true },
  { id: "key", label: "API key", hint: "Unbiased base62 secrets from the secure random generator.", needsCount: true },
  { id: "json", label: "JSON", hint: "Validate, then format or minify.", input: { label: "JSON", placeholder: '{"id": 1, "ok": true}' } },
  { id: "jwt", label: "JWT", hint: "Read header, claims and expiry. The signature is never checked.", input: { label: "Token", placeholder: "eyJhbGciOi..." } },
  { id: "base64", label: "Base64", hint: "Encodes text, or decodes Base64 and Base64url. Unicode-safe.", input: { label: "Text or Base64", placeholder: "Hello, world" } },
  { id: "url", label: "URL", hint: "Percent-encodes text, or decodes %xx escapes.", input: { label: "Text or encoded URL", placeholder: "a b&c=d" } },
  { id: "hash", label: "SHA", hint: "SHA-1, 256, 384 and 512 digests in hex.", input: { label: "Text to hash", placeholder: "abc" } },
  { id: "time", label: "Time", hint: "Unix seconds or ms to dates and back. Leave empty for now.", input: { label: "Timestamp or date", placeholder: "1735689600", optional: true } },
  { id: "case", label: "Case", hint: "camelCase, snake_case, kebab-case and more.", input: { label: "Words or identifier", placeholder: "user account id" } },
];

const LABELED_LINE = /^([^:\n]+): ([\s\S]*)$/;

function createUtilsScreen(context: ToolContext): ToolScreen {
  const { ui } = context;
  const drafts = new Map<UtilKind, string>();
  let active: UtilKind = "uuid";
  let suggestion: UtilKind | null = null;
  let output: UtilOutput | null = null;
  let running = false;

  const meta = (kind = active) => MOBILE_UTILS.find((util) => util.id === kind)!;

  const picker = MOBILE_UTILS.map((util) =>
    h("button", { type: "button", class: "chip-btn", "data-util": util.id, "aria-pressed": "false", onClick: () => select(util.id) }, util.label),
  );
  const hint = h("p", { class: "hint", id: "utils-hint", "aria-live": "polite" });

  const countInput = h("input", { id: "utils-count", class: "control mono", type: "number", inputmode: "numeric", min: "1", max: "100", value: "5" });
  const lengthSelect = selectControl("utils-length", KEY_LENGTHS.map((length) => ({ value: String(length), label: `${length} chars` })), "32");
  lengthSelect.setAttribute("aria-label", "Key length");
  const countField = field({ label: "How many (1–100)", control: countInput, controlId: "utils-count", inline: lengthSelect });

  const input = h("textarea", {
    id: "utils-input",
    class: "control textarea mono",
    rows: "6",
    spellcheck: "false",
    autocomplete: "off",
    autocapitalize: "off",
    autocorrect: "off",
  });
  const inputField = field({ label: "Your text", control: input, controlId: "utils-input", hint: "0 characters" });
  const inputLabel = inputField.element.querySelector("label")!;
  const detectText = h("span", { id: "utils-detect-text" });
  const detectBox = h(
    "div",
    { class: "notice notice-accent", id: "utils-detect", hidden: true },
    icon(Sparkles),
    detectText,
    button({ label: "Switch", id: "utils-detect-switch", variant: "ghost", onClick: () => switchToSuggestion() }),
  );

  const runButton = button({ label: "Run", iconNode: Play, variant: "primary", id: "utils-run", className: "btn-block", onClick: () => void run() });
  const runLabel = runButton.querySelector("span")!;
  const resultBody = h("div", { class: "results-body", id: "utils-result" });
  const copyAll = button({ label: "Copy all", iconNode: Copy, id: "utils-copy", onClick: () => output && void ui.copy(output.lines.join("\n"), "Result copied") });
  const reuse = button({ label: "Use as input", iconNode: CornerUpLeft, id: "utils-reuse", onClick: () => reuseResult() });

  const scroller = h(
    "div",
    { class: "screen-scroll" },
    h("div", { class: "notice" }, icon(ShieldCheck), h("span", {}, "Runs on this device. Nothing is uploaded.")),
    card(
      { title: "Pick a utility", iconNode: Wrench, badge: `${MOBILE_UTILS.length} tools` },
      h("div", { class: "chips", role: "group", "aria-label": "Utilities", id: "utils-picker" }, ...picker),
      hint,
      countField.element,
      inputField.element,
      detectBox,
      runButton,
    ),
    resultBody,
    h("p", { class: "footnote" }, "Results live only in memory and disappear when the app closes."),
  );
  const root = h("div", { class: "screen", "data-tool": "utils" }, scroller);

  const valueOf = (line: string) => {
    const match = output?.labeled ? LABELED_LINE.exec(line) : null;
    return match ? match[2] : line;
  };

  function renderResult() {
    if (!output) {
      replace(resultBody, emptyState({ iconNode: Wrench, title: "No result yet", body: "Pick a utility and tap Run. IDs, keys, JSON, JWTs, encodings, hashes, timestamps and naming cases." }));
      return;
    }
    const current = output;
    const rows = current.lines.map((line, index) => {
      const match = current.labeled ? LABELED_LINE.exec(line) : null;
      return h(
        "li",
        { class: "utils-row" },
        h("div", { class: "utils-line" }, match ? h("span", { class: "utils-key" }, match[1]) : null, h("code", {}, match ? match[2] : line)),
        iconButton({ label: `Copy line ${index + 1}`, iconNode: Copy, onClick: () => void ui.copy(valueOf(line), "Line copied") }),
      );
    });
    reuse.disabled = !meta().input || current.lines.length !== 1 || Boolean(current.labeled);
    replace(
      resultBody,
      card(
        { title: "Result", badge: current.label },
        h("ol", { class: "utils-output", id: "utils-output", "aria-label": "Utility result" }, ...rows),
        h("div", { class: "btn-row" }, copyAll, reuse, iconButton({ label: "Clear result", iconNode: Trash2, onClick: () => clearResult() })),
      ),
    );
  }

  function updateInputMeta() {
    const length = input.value.length;
    inputField.hint.textContent = `${length.toLocaleString()} character${length === 1 ? "" : "s"}`;
    const guess = meta().input ? detect(input.value) : null;
    suggestion = guess && guess !== active ? guess : null;
    detectBox.hidden = !suggestion;
    if (suggestion) detectText.textContent = `Looks like ${meta(suggestion).label}`;
  }

  function select(kind: UtilKind) {
    if (meta().input) drafts.set(active, input.value);
    active = kind;
    const info = meta();
    for (const chip of picker) chip.setAttribute("aria-pressed", String(chip.dataset.util === kind));
    hint.textContent = info.hint;
    countField.element.hidden = !info.needsCount;
    lengthSelect.hidden = kind !== "key";
    inputField.element.hidden = !info.input;
    inputField.setError(undefined);
    countField.setError(undefined);
    runLabel.textContent = info.needsCount ? `Generate ${info.label}s` : `Run ${info.label}`;
    if (info.input) {
      inputLabel.textContent = info.input.optional ? `${info.input.label} (optional)` : info.input.label;
      input.placeholder = info.input.placeholder;
      input.value = drafts.get(kind) ?? "";
    }
    updateInputMeta();
  }

  function switchToSuggestion() {
    if (!suggestion) return;
    const text = input.value;
    select(suggestion);
    input.value = text;
    updateInputMeta();
    void run();
  }

  function reuseResult() {
    if (!output || output.lines.length !== 1) return;
    input.value = valueOf(output.lines[0]);
    updateInputMeta();
    input.focus();
  }

  function clearResult() {
    output = null;
    renderResult();
  }

  async function run() {
    if (running) return;
    const info = meta();
    const errorField = info.input ? inputField : countField;
    errorField.setError(undefined);
    running = true;
    runButton.disabled = true;
    try {
      output = await generate(active, info.needsCount ? countInput.value : "", info.input ? input.value : "", Number(lengthSelect.value));
      renderResult();
      ui.toast(`${output.label}. Done on this device`);
      resultBody.scrollIntoView?.({ behavior: scrollBehavior(), block: "start" });
    } catch (error) {
      errorField.setError((error as Error).message);
    } finally {
      running = false;
      runButton.disabled = false;
    }
  }

  input.addEventListener("input", updateInputMeta);

  select("uuid");
  renderResult();

  return {
    root,
    reselect() {
      scroller.scrollTo({ top: 0, behavior: scrollBehavior() });
    },
  };
}

export const utilsTool: ToolDefinition = {
  id: "utils",
  navLabel: "Utils",
  title: "Dev Utils",
  description: "UUIDs, keys, JSON, JWT, Base64, URL, SHA, time and case helpers on this device.",
  icon: Wrench,
  network: "none",
  create: createUtilsScreen,
};
