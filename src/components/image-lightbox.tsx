/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ImageLightboxProps {
  isOpen: boolean;
  imageSrc: string;
  imageAlt: string;
  onClose: () => void;
}

const dialogClosedByProps = { closedby: "any" } as Record<string, string>;

export function ImageLightbox({
  isOpen,
  imageSrc,
  imageAlt,
  onClose,
}: ImageLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const descriptionId = useId();
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setScale(1);
      setRotation(0);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, imageSrc]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const controller = new AbortController();
    let pointerDownOutside = false;

    const isOutsideDialog = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    dialog.addEventListener(
      "pointerdown",
      (event) => {
        pointerDownOutside = event.target === dialog && isOutsideDialog(event);
      },
      { signal: controller.signal }
    );

    dialog.addEventListener(
      "pointerup",
      (event) => {
        if (
          pointerDownOutside &&
          event.target === dialog &&
          isOutsideDialog(event)
        ) {
          dialog.close();
        }
        pointerDownOutside = false;
      },
      { signal: controller.signal }
    );

    return () => controller.abort();
  }, []);

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    } else {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...dialogClosedByProps}
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      onClose={onClose}
      className="m-auto h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-white/20 bg-black/95 p-0 text-white shadow-2xl backdrop:bg-black/50 sm:w-[calc(100vw-2rem)] sm:max-w-[calc(100vw-2rem)]"
    >
      <div className="grid h-full w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-3 p-3 sm:p-4">
        <h1 id={headingId} className="sr-only">
          Image preview
        </h1>
        <p id={descriptionId} className="sr-only">
          Zoom, rotate, or close the selected article image.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-1">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Zoom out"
            onClick={() => setScale((value) => Math.max(value - 0.25, 0.5))}
            disabled={scale <= 0.5}
          >
            <ZoomOut aria-hidden="true" className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Zoom in"
            onClick={() => setScale((value) => Math.min(value + 0.25, 3))}
            disabled={scale >= 3}
          >
            <ZoomIn aria-hidden="true" className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Rotate image clockwise"
            onClick={() => setRotation((value) => (value + 90) % 360)}
          >
            <RotateCw aria-hidden="true" className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setScale(1);
              setRotation(0);
            }}
          >
            Reset
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Close image preview"
            onClick={handleCloseClick}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex min-h-0 items-center justify-center overflow-auto overscroll-contain rounded-md bg-black/40 p-2">
          {imageSrc && (
            <img
              src={imageSrc}
              alt={imageAlt}
              decoding="async"
              className="max-h-full max-w-full object-contain transition-transform duration-200 ease-out"
              style={{ transform: `scale(${scale}) rotate(${rotation}deg)` }}
              draggable={false}
            />
          )}
        </div>

        <p className="min-h-5 truncate text-center text-sm text-white/80">
          {imageAlt || "Article image"}
        </p>
      </div>
    </dialog>
  );
}
