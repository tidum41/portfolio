"use client";

import Image from "next/image";
import type { AboutEditorialRow } from "@/lib/about";

/**
 * Editorial numbered row: [01] / [02] / [03] index rail, equal-height photo
 * strip (no borders, captions, or popups), and top-aligned right-hand note.
 */
export function AboutPhotoRow({
  row,
  priority = false,
}: {
  row: AboutEditorialRow;
  priority?: boolean;
}) {
  const count = row.photos.length;
  const sizes =
    count === 2
      ? "(max-width: 767px) 46vw, (max-width: 1199px) 320px, 290px"
      : "(max-width: 767px) 31vw, (max-width: 1199px) 220px, 200px";

  return (
    <div className="about-ed-photo-row" data-count={count}>
      <span className="about-ed-index" aria-hidden="true">
        {row.index}
      </span>

      <div className="about-ed-photo-strip" data-count={count}>
        {row.photos.map((photo, idx) => (
          <div key={photo.src} className="about-ed-photo-frame">
            <Image
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              sizes={sizes}
              priority={priority && idx === 0}
              className="about-ed-photo-img"
              style={{ objectPosition: photo.objectPosition }}
            />
          </div>
        ))}
      </div>

      <div className="about-ed-row-note">
        {row.note.kind === "lines" ? (
          <ul className="about-ed-note-lines">
            {row.note.items.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : (
          <ul className="about-ed-note-orgs">
            {row.note.items.map((org) => (
              <li key={org.name} className="about-ed-note-org">
                <a
                  href={org.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-ed-inline-link"
                >
                  {org.name}
                </a>
                <span className="about-ed-note-org-role">{org.role}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
