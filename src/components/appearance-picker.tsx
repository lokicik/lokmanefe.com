"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";

function AppearanceTriggerButton(
  props: React.ComponentProps<typeof Button>
) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="touch-target transition-transform active:scale-[0.96]"
      aria-label="Text and motion appearance"
      aria-haspopup="dialog"
      aria-expanded={false}
      {...props}
    >
      <span aria-hidden="true" className="text-sm font-semibold tracking-tight">
        Aa
      </span>
    </Button>
  );
}

const warmAppearancePickerPanel = () => {
  void import("./appearance-picker-panel");
};

const AppearancePickerPanel = dynamic(
  () =>
    import("./appearance-picker-panel").then(
      (mod) => mod.AppearancePickerPanel
    ),
  {
    ssr: false,
    loading: () => <AppearanceTriggerButton />,
  }
);

export function AppearancePicker() {
  const [panelLoaded, setPanelLoaded] = React.useState(false);

  if (panelLoaded) {
    return <AppearancePickerPanel initialOpen />;
  }

  return (
    <AppearanceTriggerButton
      onPointerEnter={warmAppearancePickerPanel}
      onFocus={warmAppearancePickerPanel}
      onClick={() => setPanelLoaded(true)}
    />
  );
}
