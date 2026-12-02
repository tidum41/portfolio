/** Page background tokens from `app/globals.css` (`--color-bg`). Safari
 *  overscroll chrome reads `<meta name="theme-color">`, which cannot use CSS
 *  variables, so these stay in lockstep with the tokens by hand. */
export const THEME_BG_LIGHT = "#FBFBFB";
export const THEME_BG_DARK = "#101214";

export type SiteTheme = "light" | "dark";

export function themeBg(theme: SiteTheme): string {
  return theme === "light" ? THEME_BG_LIGHT : THEME_BG_DARK;
}

/**
 * Point every `theme-color` meta at the active `data-theme`. Media-query
 * tags follow the OS, not the toggle, so strip `media` after the boot script
 * or ThemeToggle has resolved the real theme.
 */
export function syncThemeColor(theme: SiteTheme): void {
  if (typeof document === "undefined") return;
  const color = themeBg(theme);
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.appendChild(meta);
    return;
  }
  metas.forEach((meta) => {
    meta.content = color;
    meta.removeAttribute("media");
  });
}
