"use client";

import { startTransition, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import { CASE_STUDY_BLUR_DATA_URL } from "@/lib/caseStudyBlur";
import { CASE_STUDY_MEDIA_SIZES } from "@/lib/caseStudyLayout";
import { preloadLightboxImage } from "@/lib/lightboxPreload";

type Base = {
  src: string;
  alt: string;
  caption?: string;
  priority?: boolean;
  sizes?: string;
  zoomable?: boolean;
  placeholder?: "blur" | "empty";
  /**
   * Phone-only art direction (max-width 767px): a tighter crop of the detail the
   * claim is about. Tapping still opens `src`, the full screen, in the lightbox.
   * Fixed-size figures only.
   */
  detail?: FigureDetail;
};

export type FigureDetail = {
  src: string;
  width: number;
  height: number;
  /** The phone image is the whole figure rearranged, so the lightbox opens it instead of `src`. */
  zoomSelf?: boolean;
};

const PHONE_QUERY = "(max-width: 767px)";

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
    detail,
  } = props;

  const [open, setOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | undefined>();
  const [lightboxSrc, setLightboxSrc] = useState(src);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const blurProps =
    placeholder === "blur" ? { placeholder: "blur" as const, blurDataURL: CASE_STUDY_BLUR_DATA_URL } : {};

  const media = props.fill ? (
    <div
      className="cs-figure-media cs-figure-media--fill"
      style={{ aspectRatio: props.aspectRatio ?? "16 / 10" }}
    >
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} style={{ objectFit: "contain" }} {...blurProps} />
    </div>
  ) : detail ? (
    <div className="cs-figure-media">
      <DetailPicture src={src} alt={alt} width={props.width} height={props.height} sizes={sizes} priority={priority} detail={detail} />
    </div>
  ) : (
    <div className="cs-figure-media">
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

  const zoomSrc = () => (detail?.zoomSelf && window.matchMedia(PHONE_QUERY).matches ? detail.src : src);
  const warmLightbox = () => preloadLightboxImage(zoomSrc());

  const inner = zoomable ? (
    <button
      ref={triggerRef}
      type="button"
      className="cs-figure-zoom-trigger"
      onPointerEnter={warmLightbox}
      onPointerDown={warmLightbox}
      onFocus={warmLightbox}
      onClick={(e) => {
        // On phones a detail figure shows a different crop, so it cannot stand in for `src`.
        const cropped = detail && !detail.zoomSelf && window.matchMedia(PHONE_QUERY).matches;
        const target = zoomSrc();
        const nextPreview = cropped ? undefined : e.currentTarget.querySelector("img")?.currentSrc || undefined;
        const commit = () => {
          setLightboxSrc(target);
          setPreviewSrc(nextPreview);
          setOpen(true);
        };
        // Coarse pointers (4x-throttled mobile): schedule mount as a transition so
        // React's portal commit + passive effects do not stack onto the click task.
        // Desktop fine-pointer stays synchronous for minimum open latency.
        if (window.matchMedia("(pointer: coarse)").matches) {
          startTransition(commit);
        } else {
          commit();
        }
      }}
      aria-label={`Enlarge: ${alt}`}
    >
      {media}
    </button>
  ) : (
    media
  );

  return (
    <figure className={detail ? "cs-figure cs-figure--detail" : "cs-figure"}>
      {inner}
      {caption ? <figcaption className="cs-figcaption">{caption}</figcaption> : null}
      {zoomable && (
        <CaseStudyLightbox src={lightboxSrc} alt={alt} open={open} onClose={() => setOpen(false)} returnFocusRef={triggerRef} previewSrc={previewSrc} />
      )}
    </figure>
  );
}

/** <picture> with a phone crop and the full desktop frame, both through next/image. */
function DetailPicture({
  src,
  alt,
  width,
  height,
  sizes,
  priority,
  detail,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  priority: boolean;
  detail: FigureDetail;
}) {
  const common = { alt, priority };
  const desktop = getImageProps({ ...common, src, width, height, sizes }).props;
  const phone = getImageProps({ ...common, src: detail.src, width: detail.width, height: detail.height, sizes: "100vw" }).props;
  return (
    <picture>
      <source media={PHONE_QUERY} srcSet={phone.srcSet} sizes="100vw" width={detail.width} height={detail.height} />
      <source srcSet={desktop.srcSet} sizes={sizes} />
      <img {...desktop} alt={alt} style={{ width: "100%", height: "auto", display: "block" }} />
    </picture>
  );
}
