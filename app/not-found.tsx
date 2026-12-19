import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "60dvh",
      textAlign: "center",
      fontFamily: "var(--font-sans)",
      padding: "0 var(--page-px)",
    }}>
      <p style={{ fontSize: "var(--type-sm, 14px)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: "0 0 var(--space-15, 12px)", fontVariantNumeric: "tabular-nums", letterSpacing: "var(--type-tracking-none, 0.04em)" }}>404</p>
      <h1 style={{ fontSize: "var(--type-base, 15px)", lineHeight: "var(--type-base-lh, 26px)", fontWeight: 400, color: "var(--color-text-secondary)", margin: "0 0 var(--space-4, 32px)" }}>Let&rsquo;s take you back to more&hellip;</h1>
      <Link href="/" style={{ fontSize: "var(--type-sm, 14px)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-secondary)", textDecoration: "underline" }}>
        Back to Work
      </Link>
    </div>
  );
}
