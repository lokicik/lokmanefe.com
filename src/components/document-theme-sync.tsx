"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

const themeColors: Record<string, string> = {
  light: "#ffffff",
  dark: "#0a0a0a",
  blue: "#153f50",
  sepia: "#f1ead7",
  "soft-dark": "#222529",
};

export function DocumentThemeSync() {
  const { theme, resolvedTheme } = useTheme();

  useEffect(() => {
    const activeTheme = theme === "system" ? resolvedTheme : theme;
    if (!activeTheme) return;

    const nextColor = themeColors[activeTheme] ?? themeColors.light;
    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (themeColor && themeColor.getAttribute("content") !== nextColor) {
      themeColor.setAttribute("content", nextColor);
    }
  }, [resolvedTheme, theme]);

  return null;
}
