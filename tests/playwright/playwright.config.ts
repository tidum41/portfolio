import { chromium, type Browser, type BrowserContextOptions, type LaunchOptions } from "playwright";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3041";

export const PLAYWRIGHT_BROWSERS_PATH =
  process.env.PLAYWRIGHT_BROWSERS_PATH ?? "/home/box/.cache/ms-playwright";

export const LAUNCH_OPTIONS: LaunchOptions = {
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required"],
};

export const MOBILE_CONTEXT_OPTIONS: BrowserContextOptions = {
  viewport: { width: 392, height: 844 },
  hasTouch: true,
  isMobile: true,
  colorScheme: "dark",
};

export const DESKTOP_CONTEXT_OPTIONS: BrowserContextOptions = {
  viewport: { width: 1440, height: 900 },
  hasTouch: false,
  isMobile: false,
  colorScheme: "dark",
};

export async function launchBrowser(): Promise<Browser> {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = PLAYWRIGHT_BROWSERS_PATH;
  }
  return chromium.launch(LAUNCH_OPTIONS);
}
