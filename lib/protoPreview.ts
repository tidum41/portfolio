"use client";

import { useEffect, useLayoutEffect as _useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";

const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

const PROTO_SEARCH = "proto-search";
let historyPatched = false;

/** Preview URLs change `?toc=` / `?back=` without a pathname change. */
function patchHistoryForSearch() {
  if (historyPatched || typeof window === "undefined") return;
  historyPatched = true;
  const fire = () => window.dispatchEvent(new Event(PROTO_SEARCH));
  const wrap = (fn: History["pushState"]) =>
    function (this: History, data: unknown, unused: string, url?: string | URL | null) {
      const ret = fn.call(this, data, unused, url);
      fire();
      return ret;
    };
  history.pushState = wrap(history.pushState);
  history.replaceState = wrap(history.replaceState);
}

/** Prototype-only query param. Hard-load preview URLs; not for shipping. */
export function useProtoParam(key: string): string | null {
  const pathname = usePathname();
  const [value, setValue] = useState<string | null>(null);
  useLayoutEffect(() => {
    patchHistoryForSearch();
    const sync = () => setValue(new URLSearchParams(window.location.search).get(key));
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener(PROTO_SEARCH, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener(PROTO_SEARCH, sync);
    };
  }, [key, pathname]);
  return value;
}
