/** The native child must resize only when the toolbar actually changes height. */
export function toolbarResizeTarget(autoHide: boolean, hovered: boolean, keyboardFocus: boolean, collapsed: boolean): boolean | null {
  const target = autoHide && !hovered && !keyboardFocus;
  return target === collapsed ? null : target;
}

export const TOOLBAR_REVEAL_MS = 180;
export const TOOLBAR_HIDE_MS = 650;
