const RULE_ID = 1;

export async function ensureIframeUnblockRule(): Promise<void> {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const hasRule = existing.some((r) => r.id === RULE_ID);
  if (hasRule) return;

  const rule: chrome.declarativeNetRequest.Rule = {
    id: RULE_ID,
    priority: 1,
    action: {
      type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
      responseHeaders: [
        {
          header: "x-frame-options",
          operation: chrome.declarativeNetRequest.HeaderOperation.REMOVE
        },
        {
          header: "content-security-policy",
          operation: chrome.declarativeNetRequest.HeaderOperation.REMOVE
        },
        {
          header: "content-security-policy-report-only",
          operation: chrome.declarativeNetRequest.HeaderOperation.REMOVE
        }
      ]
    },
    condition: {
      resourceTypes: [chrome.declarativeNetRequest.ResourceType.SUB_FRAME]
    }
  };

  await chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [rule],
    removeRuleIds: [RULE_ID]
  });
}

export async function removeIframeUnblockRule(): Promise<void> {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [RULE_ID]
  });
}
