import { OverlayCoordinator } from "../coordinator/overlay-coordinator";
import { SettingsCoordinator } from "../coordinator/settings-coordinator";
import { isSystemPageLocation } from "../atoms/system-page-checker";

async function bootstrap(): Promise<void> {
  if (isSystemPageLocation(window.location)) return;
  if (window.top !== window) return;

  const settings = new SettingsCoordinator();
  await settings.init();
  const overlay = new OverlayCoordinator(settings);
  overlay.start();
}

void bootstrap().catch((err) => {
  console.warn("[popWebUp] bootstrap failed:", err);
});
