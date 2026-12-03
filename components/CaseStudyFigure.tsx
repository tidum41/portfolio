"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import CaseStudyLightbox, { preloadLightboxImage } from "@/components/CaseStudyLightbox";
import { CASE_STUDY_BLUR_DATA_URL } from "@/lib/caseStudyBlur";
import { CASE_STUDY_MEDIA_SIZES } from "@/lib/caseStudyLayout";
import { canMorphLightbox, runLightboxTransition } from "@/lib/lightboxTransition";

type Base = {
  src: string;
  alt: string;
  caption?: string;
  priority?: boolean;
  sizes?: string;
  zoomable?: boolean;
  placeholder?: "blur" | "empty";
};

type Fixed = Base & {
  width: number;
  height: number;
  fill?: false;
  aspectRatio?: never;
};

type Fill = Base & {
  fill: true;
  aspectRatio?: string;
  width?: never;
  height?: never;
};

export default function CaseStudyFigure(props: Fixed | Fill) {
  const {
    src,
    alt,
    caption,
    priority = false,
    sizes = CASE_STUDY_MEDIA_SIZES,
    zoomable = true,
    placeholder = "blur",
  } = props;

  const [open, setOpen] = useState(false);
  const [morph, setMorph] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | undefined>();
  const [previewSize, setPreviewSize] = useState<{ width: number; height: number } | undefined>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  const blurProps =
    placeholder === "blur" ? { placeholder: "blur" as const, blurDataURL: CASE_STUDY_BLUR_DATA_URL } : {};

  const media = props.fill ? (
    <div
      className="cs-figure-media cs-figure-media--fill"
      style={{ aspectRatio: props.aspectRatio ?? "16 / 10" }}
    >
      <div ref={sourceRef} className="cs-figure-fill-inner">
        <Image src={src} alt={alt} fill priority={priority} sizes={sizes} style={{ objectFit: "contain" }} {...blurProps} />
      </div>
    </div>
  ) : (
    <div ref={sourceRef} className="cs-figure-media">
      <Image
        src={src}
        alt={alt}
        width={props.width}
        height={props.height}
        priority={priority}
        sizes={sizes}
        style={{ width: "100%", height: "auto", display: "block" }}
        {...blurProps}
      />
    </div>
  );

  const inner = zoomable ? (
    <button
      ref={triggerRef}
      type="button"
      className="cs-figure-zoom-trigger"
      onPointerEnter={() => preloadLightboxImage(src)}
      onFocus={() => preloadLightboxImage(src)}
      onTouchStart={() => preloadLightboxImage(src)}
      onClick={(e) => {
        const img = e.currentTarget.querySelector("img");
        const ready = Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
        const nextPreview = img?.currentSrc || undefined;
        const nextSize = ready && img ? { width: img.naturalWidth, height: img.naturalHeight } : undefined;
        const sourceEl = ready ? sourceRef.current : null;
        const willMorph = canMorphLightbox(sourceEl);
        runLightboxTransition(
          sourceEl,
          () => {
            setPreviewSrc(nextPreview);
            setPreviewSize(nextSize);
            setMorph(willMorph);
            setOpen(true);
          },
          { direction: "open" },
        );
      }}
      aria-label={`Enlarge: ${alt}`}
    >
      {media}
    </button>
  ) : (
    media
  );

  return (
    <figure className="cs-figure">
      {inner}
      {caption ? <figcaption className="cs-figcaption">{caption}</figcaption> : null}
      {zoomable && (
        <CaseStudyLightbox
          src={src}
          alt={alt}
          open={open}
          onClose={() => setOpen(false)}
          returnFocusRef={triggerRef}
          sourceRef={sourceRef}
          previewSrc={previewSrc}
          previewSize={previewSize}
          morph={morph}
        />
      )}
    </figure>
  );
}
