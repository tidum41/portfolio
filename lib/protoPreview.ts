"use client";

import { useEffect, useLayoutEffect as _useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";

const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

/** Prototype-only query param. Hard-load preview URLs; not for shipping. */
export function useProtoParam(key: string): string | null {
  const pathname = usePathname();
  const [value, setValue] = useState<string | null>(null);
  useLayoutEffect(() => {
    setValue(new URLSearchParams(window.location.search).get(key));
  }, [key, pathname]);
  return value;
}
