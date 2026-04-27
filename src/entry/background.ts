import {
  ensureIframeUnblockRule,
  removeIframeUnblockRule
} from "../coordinator/header-rule-manager";
import { registerMessageHandler } from "../coordinator/message-bus";
import { ensureDefaultsInstalled, subscribeSettings } from "../molecules/settings-store";

async function bootstrap(): Promise<void> {
  await ensureDefaultsInstalled();
  await ensureIframeUnblockRule();
}

chrome.runtime.onInstalled.addListener(() => {
  void bootstrap();
});
chrome.runtime.onStartup.addListener(() => {
  void bootstrap();
});

void bootstrap();

subscribeSettings(async (next) => {
  if (next.enabled) {
    await ensureIframeUnblockRule();
  } else {
    await removeIframeUnblockRule();
  }
});

registerMessageHandler(async (msg) => {
  switch (msg.type) {
    case "open-in-new-tab":
      await chrome.tabs.create({ url: msg.url, active: true });
      return { type: "ok" };
    case "ping":
      return { type: "ok" };
    default:
      return { type: "error", message: "unknown message" };
  }
});

chrome.action.onClicked.addListener(() => {
  void chrome.runtime.openOptionsPage();
});
