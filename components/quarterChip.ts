/**
 * BruinLease (tidum41/ucsubla) quarter data and quarter chip, shared by the
 * QuarterPicker demo and the calendar diagram. Values mirror the app's
 * FilterModal QUARTER_DATES and ChipGroup `pill` chip. Light theme only.
 * Not a client module, so server components can read these values.
 */
import type { CSSProperties } from "react";

export const C = {
    uclaBlue: "#2d68c4",
    onBlue: "#ffffff",
    blueBg: "rgba(45,104,196,0.1)",
    darkSlate: "#0f172a",
    slateGray: "#64748b",
    lightSlate: "#94a3b8",
    border: "#E2E8F0",
    background: "#efefef",
    white: "#ffffff",
    font: "var(--font-sans)",
};

export const QUARTERS = [
    { value: "spring", label: "Spring 2026", moveIn: "2026-03-25", moveOut: "2026-06-12" },
    { value: "summer", label: "Summer 2026", moveIn: "2026-06-22", moveOut: "2026-09-11" },
    { value: "fall",   label: "Fall 2026",   moveIn: "2026-09-21", moveOut: "2026-12-11" },
    { value: "winter", label: "Winter 2027", moveIn: "2027-01-04", moveOut: "2027-03-19" },
];

export function quarterChipStyle(isSelected: boolean): CSSProperties {
    return {
        padding: "8px 16px",
        borderRadius: 9999,
        border: isSelected ? `1px solid ${C.uclaBlue}` : `1px solid ${C.border}`,
        background: isSelected ? C.blueBg : C.white,
        color: isSelected ? C.uclaBlue : C.slateGray,
        fontWeight: 400,
        fontSize: 14,
        fontFamily: C.font,
        lineHeight: "20px",
        whiteSpace: "nowrap",
        userSelect: "none",
    };
}
