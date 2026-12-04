"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import CopyEmail from "@/components/CopyEmail";
import FooterTypingTest from "@/components/FooterTypingTest";
import { FOOTER_LINKS } from "@/lib/site";

const isDev = process.env.NODE_ENV === "development";

const linkStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: "var(--type-chrome, var(--fs-body))",
  lineHeight: "var(--type-chrome-lh, var(--lh-body))",
  letterSpacing: "var(--ls-body)",
  textDecoration: "none" as const,
};

function FooterShell({
  above,
  children,
}: {
  above?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <footer className="intro-hide">
      <style>{`
        .footer-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px var(--page-px);
          padding-bottom: calc(24px + env(safe-area-inset-bottom));
        }
        .footer-links {
          display: flex;
          align-items: center;
          gap: 24px;
          list-style: none;
          margin: 0;
          padding: 0;
          line-height: var(--lh-body);
        }
        .footer-links li {
          line-height: var(--lh-body);
        }
        /* One row at every width: name left, links right. */
      `}</style>
      <div style={{ maxWidth: "var(--site-max-w)", margin: "0 auto" }}>
        {above}
        <div className="footer-inner">{children}</div>
      </div>
    </footer>
  );
}

export default function Footer() {
  // Cursor IDE's browser preview injects data-cursor-ref onto SSR'd links
  // before React hydrates — defer link rendering in dev so server/client DOM
  // match. Production keeps full SSR for SEO/crawlers.
  const [mounted, setMounted] = useState(!isDev);
  const pathname = usePathname();
  const isHome = pathname === "/";

  useEffect(() => {
    if (isDev) setMounted(true);
  }, []);

  if (!mounted) {
    return <FooterShell />;
  }

  return (
    <FooterShell above={isHome ? <FooterTypingTest /> : null}>
      <Link
        href="/"
        className="footer-link"
        style={{ ...linkStyle, color: "var(--color-text-muted)" }}
      >
        Mudit Mahajan
      </Link>

      <nav aria-label="Social links">
        <ul className="footer-links">
          {FOOTER_LINKS.map((item) => (
            <li key={item.label}>
              {"copyEmail" in item ? (
                <CopyEmail
                  unstyled
                  className="footer-link"
                  style={{ ...linkStyle, color: "var(--color-text-3, var(--color-text-primary))" }}
                >
                  {item.label}
                </CopyEmail>
              ) : (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                  style={{ ...linkStyle, color: "var(--color-text-3, var(--color-text-primary))" }}
                >
                  {item.label}
                </a>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </FooterShell>
  );
}
