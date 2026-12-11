"use client";

// ?nudge gate for the phone-position tool on /ucla-sublease. Without ?nudge
// this renders nothing and loads nothing beyond one query-string check.
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const PhoneNudgePanel = dynamic(() => import("@/components/PhoneNudgePanel"), { ssr: false });

export default function PhoneNudge() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("nudge")) setOn(true);
  }, []);
  return on ? <PhoneNudgePanel /> : null;
}
