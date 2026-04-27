import type { PopWebUpSettings, PrefetchMode } from "./settings-store";

export interface OptionsUIHooks {
  load: () => Promise<PopWebUpSettings>;
  save: (next: PopWebUpSettings) => Promise<void>;
}

export async function renderOptionsUI(
  mount: HTMLElement,
  hooks: OptionsUIHooks
): Promise<void> {
  const settings = await hooks.load();

  mount.innerHTML = `
    <div class="card">
      <h1>popWebUp</h1>
      <p class="subtitle">Shift + Click any link to preview it as an overlay.</p>

      <label class="row toggle">
        <span class="row-label">Enable popWebUp</span>
        <input type="checkbox" id="enabled" />
      </label>

      <div class="row">
        <span class="row-label">Hover prefetch</span>
        <p class="hint">Warm the HTTP cache so previews open instantly. Light browsers throttle these requests.</p>
        <div class="radio-group">
          <label><input type="radio" name="prefetch" value="hover" /> <span>On hover (fastest)</span></label>
          <label><input type="radio" name="prefetch" value="shift-hover" /> <span>Only when Shift is held (saves bandwidth)</span></label>
          <label><input type="radio" name="prefetch" value="off" /> <span>Off</span></label>
        </div>
      </div>

      <div class="row">
        <span class="row-label">Domain blocklist</span>
        <p class="hint">One per line. Subdomains are matched too. e.g. <code>chase.com</code></p>
        <textarea id="blocklist" rows="8" spellcheck="false"></textarea>
      </div>

      <div class="footer">
        <span id="status" class="status"></span>
        <button id="save" type="button">Save</button>
      </div>
    </div>
  `;

  const enabledInput = mount.querySelector<HTMLInputElement>("#enabled")!;
  const blocklistInput = mount.querySelector<HTMLTextAreaElement>("#blocklist")!;
  const saveBtn = mount.querySelector<HTMLButtonElement>("#save")!;
  const statusEl = mount.querySelector<HTMLElement>("#status")!;
  const prefetchRadios = mount.querySelectorAll<HTMLInputElement>(
    'input[name="prefetch"]'
  );

  enabledInput.checked = settings.enabled;
  blocklistInput.value = settings.blocklist.join("\n");
  for (const radio of prefetchRadios) {
    radio.checked = radio.value === settings.prefetchMode;
  }

  saveBtn.addEventListener("click", async () => {
    let chosenMode: PrefetchMode = settings.prefetchMode;
    for (const radio of prefetchRadios) {
      if (radio.checked) chosenMode = radio.value as PrefetchMode;
    }
    const next: PopWebUpSettings = {
      enabled: enabledInput.checked,
      blocklist: blocklistInput.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      prefetchMode: chosenMode
    };
    saveBtn.disabled = true;
    statusEl.textContent = "Saving…";
    try {
      await hooks.save(next);
      statusEl.textContent = "Saved.";
      setTimeout(() => (statusEl.textContent = ""), 1500);
    } catch (err) {
      statusEl.textContent = `Error: ${(err as Error).message}`;
    } finally {
      saveBtn.disabled = false;
    }
  });
}
