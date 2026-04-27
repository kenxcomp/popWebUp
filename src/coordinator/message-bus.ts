export type PopWebUpMessage =
  | { type: "open-in-new-tab"; url: string }
  | { type: "ping" };

export type PopWebUpResponse =
  | { type: "ok" }
  | { type: "error"; message: string };

export function sendMessage(msg: PopWebUpMessage): Promise<PopWebUpResponse> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (response: PopWebUpResponse) => {
      if (chrome.runtime.lastError) {
        resolve({ type: "error", message: chrome.runtime.lastError.message ?? "unknown" });
        return;
      }
      resolve(response ?? { type: "ok" });
    });
  });
}

export type MessageHandler = (
  msg: PopWebUpMessage,
  sender: chrome.runtime.MessageSender
) => Promise<PopWebUpResponse> | PopWebUpResponse;

export function registerMessageHandler(handler: MessageHandler): void {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    Promise.resolve(handler(msg as PopWebUpMessage, sender))
      .then(sendResponse)
      .catch((err: Error) =>
        sendResponse({ type: "error", message: err.message } satisfies PopWebUpResponse)
      );
    return true;
  });
}
