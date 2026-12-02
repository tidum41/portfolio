/** Browser chrome / overscroll `theme-color` — matches `--color-bg`. */
export const THEME_COLOR = {
  light: "#FBFBFB",
  dark: "#101214",
} as const;

export type SiteTheme = keyof typeof THEME_COLOR;

export function themeColorFor(theme: SiteTheme): string {
  return THEME_COLOR[theme];
}

/** Point every `theme-color` meta at the active `--color-bg` token. */
export function applyThemeColor(theme: SiteTheme): void {
  const color = THEME_COLOR[theme];
  const metas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
  const meta = metas[0] ?? document.createElement("meta");
  if (!metas[0]) {
    meta.setAttribute("name", "theme-color");
    document.head.appendChild(meta);
  }
  meta.removeAttribute("media");
  meta.setAttribute("content", color);
  for (let i = 1; i < metas.length; i++) metas[i].remove();
}
