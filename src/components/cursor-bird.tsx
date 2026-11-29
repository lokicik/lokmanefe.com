"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { PARROT_PREFERENCE_EVENT } from "@/lib/appearance";

const DISPLAY_SIZE = 64;
const HALF_DISPLAY_SIZE = DISPLAY_SIZE / 2;
const CONTENT_HALF_WIDTH = 448;
const RAIL_GUTTER = 32;
const CURSOR_LANDING_RADIUS = 72;
const CURSOR_TAKEOFF_TRAVEL = 88;
const FLIGHT_FRAME_MS = 110;
const FLIGHT_SPEED_PX_PER_SECOND = 150;
const SPRITE_FRAME_COUNT = 4;
const SPRITE_DIRECTION_COUNT = 8;

function directionFromVector(dx: number, dy: number): number {
  const degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
  return Math.floor(((degrees + 360 + 22.5) % 360) / 45);
}

function clampToRightRail(
  x: number,
  y: number,
  viewportWidth: number,
  viewportHeight: number
): readonly [number, number] {
  const railStart = viewportWidth / 2 + CONTENT_HALF_WIDTH;
  const minX = Math.min(
    viewportWidth - HALF_DISPLAY_SIZE,
    railStart + RAIL_GUTTER
  );
  const maxX = Math.max(minX, viewportWidth - HALF_DISPLAY_SIZE);
  const maxY = Math.max(
    HALF_DISPLAY_SIZE,
    viewportHeight - HALF_DISPLAY_SIZE
  );

  return [
    Math.min(Math.max(x, minX), maxX),
    Math.min(Math.max(y, HALF_DISPLAY_SIZE), maxY),
  ];
}

export function CursorBird() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme, theme } = useTheme();
  const [parrotAllowed, setParrotAllowed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const eligibilityQuery = window.matchMedia(
      "(min-width: 1280px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    const syncEligibility = () => {
      setParrotAllowed(
        eligibilityQuery.matches &&
          document.documentElement.dataset.parrotEnabled !== "false"
      );
    };
    const handlePreference = (event: Event) => {
      const enabled = (event as CustomEvent<boolean>).detail;
      setParrotAllowed(eligibilityQuery.matches && enabled);
    };

    syncEligibility();
    eligibilityQuery.addEventListener("change", syncEligibility, {
      signal: controller.signal,
    });
    window.addEventListener(PARROT_PREFERENCE_EVENT, handlePreference, {
      signal: controller.signal,
    });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!parrotAllowed) return;

    const wrapper = wrapperRef.current;
    const sprite = spriteRef.current;
    if (!wrapper || !sprite) return;

    const controller = new AbortController();
    let viewportWidth = window.innerWidth;
    let viewportHeight = window.innerHeight;
    let [positionX, positionY] = clampToRightRail(
      viewportWidth - 72,
      viewportHeight * 0.42,
      viewportWidth,
      viewportHeight
    );
    let targetX = positionX;
    let targetY = positionY;
    let restTargetX = targetX;
    let restTargetY = targetY;
    let lastFrameTime = performance.now();
    let flightStartedAt = lastFrameTime;
    let wasFlying = false;
    let direction = 0;
    let animationFrame = 0;
    let isLoopRunning = false;
    let lastRenderedX = Number.NaN;
    let lastRenderedY = Number.NaN;
    let lastSpriteDirection = 0;
    let lastSheetFrame = 0;

    const placeParrot = (x: number, y: number) => {
      const nextX = Math.round(x - HALF_DISPLAY_SIZE);
      const nextY = Math.round(y - HALF_DISPLAY_SIZE);
      if (nextX === lastRenderedX && nextY === lastRenderedY) return;
      lastRenderedX = nextX;
      lastRenderedY = nextY;
      wrapper.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
    };

    const updateSprite = (
      nextDirection: number,
      mode: "flight" | "idle",
      frame: number
    ) => {
      const sheetFrame = mode === "flight" ? frame + 1 : 0;
      if (
        nextDirection === lastSpriteDirection &&
        sheetFrame === lastSheetFrame
      ) {
        return;
      }
      lastSpriteDirection = nextDirection;
      lastSheetFrame = sheetFrame;
      sprite.style.backgroundPosition = `-${sheetFrame * DISPLAY_SIZE}px -${
        nextDirection * DISPLAY_SIZE
      }px`;
    };

    const stopLoop = () => {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
      isLoopRunning = false;
      if (wrapper.style.willChange) {
        wrapper.style.willChange = "";
      }
    };

    const tick = (now: number) => {
      animationFrame = 0;
      if (document.hidden) {
        stopLoop();
        return;
      }

      const deltaMs = Math.min(Math.max(now - lastFrameTime, 0), 64);
      lastFrameTime = now;

      const dx = targetX - positionX;
      const dy = targetY - positionY;
      const distance = Math.hypot(dx, dy);
      const cursorTravelFromRest = Math.hypot(
        targetX - restTargetX,
        targetY - restTargetY
      );
      const shouldFly = wasFlying
        ? distance > CURSOR_LANDING_RADIUS
        : cursorTravelFromRest > CURSOR_TAKEOFF_TRAVEL;

      if (shouldFly && distance > 0) {
        if (!wasFlying) {
          flightStartedAt = now;
          wrapper.style.willChange = "transform";
        }
        wasFlying = true;
        direction = directionFromVector(dx, dy);

        const step = Math.min(
          Math.max(0, distance - CURSOR_LANDING_RADIUS),
          (FLIGHT_SPEED_PX_PER_SECOND * deltaMs) / 1000
        );
        positionX += (dx / distance) * step;
        positionY += (dy / distance) * step;

        updateSprite(
          direction,
          "flight",
          Math.floor((now - flightStartedAt) / FLIGHT_FRAME_MS) %
            (SPRITE_FRAME_COUNT - 1)
        );
        placeParrot(positionX, positionY);
        animationFrame = window.requestAnimationFrame(tick);
      } else {
        if (wasFlying) {
          restTargetX = targetX;
          restTargetY = targetY;
        }
        wasFlying = false;
        updateSprite(direction, "idle", 0);
        placeParrot(positionX, positionY);
        stopLoop();
      }
    };

    const startLoop = () => {
      if (isLoopRunning || document.hidden) return;
      isLoopRunning = true;
      lastFrameTime = performance.now();
      wrapper.style.willChange = "transform";
      animationFrame = window.requestAnimationFrame(tick);
    };

    const handleMouseMove = (event: MouseEvent) => {
      [targetX, targetY] = clampToRightRail(
        event.clientX,
        event.clientY,
        viewportWidth,
        viewportHeight
      );

      if (isLoopRunning || document.hidden) return;

      const distance = Math.hypot(targetX - positionX, targetY - positionY);
      const cursorTravelFromRest = Math.hypot(
        targetX - restTargetX,
        targetY - restTargetY
      );
      const shouldFly = wasFlying
        ? distance > CURSOR_LANDING_RADIUS
        : cursorTravelFromRest > CURSOR_TAKEOFF_TRAVEL;

      if (shouldFly && distance > 0) {
        startLoop();
      }
    };

    const handleResize = () => {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      [targetX, targetY] = clampToRightRail(
        targetX,
        targetY,
        viewportWidth,
        viewportHeight
      );
      [restTargetX, restTargetY] = clampToRightRail(
        restTargetX,
        restTargetY,
        viewportWidth,
        viewportHeight
      );
      [positionX, positionY] = clampToRightRail(
        positionX,
        positionY,
        viewportWidth,
        viewportHeight
      );
      placeParrot(positionX, positionY);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (wasFlying) {
        startLoop();
      }
    };

    placeParrot(positionX, positionY);

    window.addEventListener("mousemove", handleMouseMove, {
      passive: true,
      signal: controller.signal,
    });
    window.addEventListener("resize", handleResize, {
      passive: true,
      signal: controller.signal,
    });
    document.addEventListener("visibilitychange", handleVisibilityChange, {
      signal: controller.signal,
    });

    return () => {
      stopLoop();
      controller.abort();
    };
  }, [parrotAllowed]);

  if (!parrotAllowed) return null;

  const useBlackSprite =
    theme === "light" ||
    theme === "sepia" ||
    (theme === "system" && resolvedTheme === "light");

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-20 h-16 w-16 select-none"
      style={{
        transform: "translate3d(110vw, 40vh, 0)",
      }}
    >
      <div
        ref={spriteRef}
        className="h-16 w-16"
        style={{
          backgroundImage: `url(/assets/parrot/parrot-sprites-${
            useBlackSprite ? "black" : "white"
          }.png)`,
          backgroundPosition: "0px 0px",
          backgroundRepeat: "no-repeat",
          backgroundSize: `${
            DISPLAY_SIZE * SPRITE_FRAME_COUNT
          }px ${DISPLAY_SIZE * SPRITE_DIRECTION_COUNT}px`,
          imageRendering: "pixelated",
        }}
      />
    </div>
  );
}
