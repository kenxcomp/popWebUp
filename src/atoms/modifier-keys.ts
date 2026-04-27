export interface MouseModifierState {
  shiftOnly: boolean;
  isLeftButton: boolean;
}

export function inspectMouseModifiers(event: MouseEvent): MouseModifierState {
  const isLeftButton = event.button === 0;
  const shiftOnly =
    event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey;
  return { shiftOnly, isLeftButton };
}

export function isShiftLeftClick(event: MouseEvent): boolean {
  const m = inspectMouseModifiers(event);
  return m.isLeftButton && m.shiftOnly;
}
