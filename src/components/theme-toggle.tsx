"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Moon, Sun, Palette, Monitor, Droplets } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

const themes = [
  { name: "Light", value: "light", icon: Sun },
  { name: "Dark", value: "dark", icon: Moon },
  { name: "Blue", value: "blue", icon: Droplets },
  { name: "Sepia", value: "sepia", icon: Palette },
  { name: "Soft Dark", value: "soft-dark", icon: Moon },
  { name: "System", value: "system", icon: Monitor },
];

const warmThemeTogglePanel = () => {
  void import("./theme-toggle-panel");
};

const ThemeTogglePanel = dynamic(
  () => import("./theme-toggle-panel").then((mod) => mod.ThemeTogglePanel),
  {
    ssr: false,
    loading: () => (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="touch-target"
        aria-label="Loading theme options"
      >
        <Sun aria-hidden="true" className="h-[1.2rem] w-[1.2rem]" />
      </Button>
    ),
  }
);

export function ThemeToggle() {
  const { theme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [panelLoaded, setPanelLoaded] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="touch-target"
        aria-label="Loading theme options"
      >
        <Sun aria-hidden="true" className="h-[1.2rem] w-[1.2rem]" />
      </Button>
    );
  }

  if (panelLoaded) {
    return <ThemeTogglePanel initialOpen />;
  }

  const selectedTheme =
    themes.find((themeOption) => themeOption.value === theme) ?? themes[5];
  const CurrentThemeIcon = selectedTheme.icon;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="touch-target transition-transform active:scale-[0.96]"
      aria-label={`Color theme: ${selectedTheme.name}`}
      aria-haspopup="dialog"
      aria-expanded={false}
      onPointerEnter={warmThemeTogglePanel}
      onFocus={warmThemeTogglePanel}
      onClick={() => setPanelLoaded(true)}
    >
      <CurrentThemeIcon
        aria-hidden="true"
        className="h-[1.2rem] w-[1.2rem]"
      />
    </Button>
  );
}
