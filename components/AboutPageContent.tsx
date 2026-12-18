"use client";

import AboutDirectionH from "@/components/AboutDirectionH";

/**
 * /about content, mounted once by PersistentAboutShell and kept alive across tabs.
 * `visible` is false while the shell hides the page: AboutDirectionH pauses audio
 * and stops its analysis / canvas loops. The shell's `playEnter` / `enterEpoch`
 * entrance props are accepted for the shared contract; this page has no staged
 * entrance.
 */
export default function AboutPageContent({
  visible = true,
}: {
  visible?: boolean;
  playEnter?: boolean;
  enterEpoch?: number;
}) {
  return <AboutDirectionH visible={visible} />;
}
