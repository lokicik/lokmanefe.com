"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";

const ImageLightbox = dynamic(
  () => import("@/components/image-lightbox").then((mod) => mod.ImageLightbox),
  { ssr: false }
);

type LightboxState = {
  isOpen: boolean;
  imageSrc: string;
  imageAlt: string;
};

export function ArticleImageLightbox() {
  const [hasOpened, setHasOpened] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState>({
    isOpen: false,
    imageSrc: "",
    imageAlt: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    const openImage = (image: HTMLImageElement) => {
      setHasOpened(true);
      setLightbox({
        isOpen: true,
        imageSrc: image.currentSrc || image.src,
        imageAlt: image.alt || "",
      });
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement) || !target.closest(".prose")) {
        return;
      }
      event.preventDefault();
      openImage(target);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement) || !target.closest(".prose")) {
        return;
      }
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openImage(target);
    };

    document.addEventListener("click", handleClick, {
      signal: controller.signal,
    });
    document.addEventListener("keydown", handleKeyDown, {
      signal: controller.signal,
    });

    return () => controller.abort();
  }, []);

  const handleClose = useCallback(() => {
    setLightbox((current) =>
      current.isOpen ? { ...current, isOpen: false } : current
    );
  }, []);

  if (!hasOpened) return null;

  return (
    <ImageLightbox
      isOpen={lightbox.isOpen}
      imageSrc={lightbox.imageSrc}
      imageAlt={lightbox.imageAlt}
      onClose={handleClose}
    />
  );
}
