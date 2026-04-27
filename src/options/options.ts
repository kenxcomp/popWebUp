import { renderOptionsUI } from "../molecules/options-ui";
import { loadSettings, saveSettings } from "../molecules/settings-store";

const root = document.getElementById("root");
if (root) {
  void renderOptionsUI(root, {
    load: () => loadSettings(),
    save: (next) => saveSettings(next)
  });
}
