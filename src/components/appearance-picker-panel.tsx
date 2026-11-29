"use client";

import * as React from "react";
import { Bird, Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  APPEARANCE_PRESETS,
  APPEARANCE_STORAGE_KEYS,
  DEFAULT_APPEARANCE_PRESET_ID,
  DEFAULT_TEXT_SIZE_ID,
  PARROT_PREFERENCE_EVENT,
  TEXT_SIZES,
  isAppearancePresetId,
  isTextSizeId,
  type AppearancePresetId,
  type TextSizeId,
} from "@/lib/appearance";

function safeGetStorageItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorageItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors (e.g., private browsing or quota exceeded).
  }
}

function applyPreset(presetId: AppearancePresetId) {
  const preset = APPEARANCE_PRESETS.find((item) => item.id === presetId);
  if (!preset) return;

  const root = document.documentElement;
  root.dataset.appearance = presetId;
  root.style.setProperty("--font-body", `var(${preset.bodyCssVar})`);
  root.style.setProperty("--font-heading", `var(${preset.headingCssVar})`);
  safeSetStorageItem(APPEARANCE_STORAGE_KEYS.preset, presetId);
}

function applyTextSize(textSizeId: TextSizeId) {
  const textSize = TEXT_SIZES.find((item) => item.id === textSizeId);
  if (!textSize) return;

  const root = document.documentElement;
  root.dataset.textSize = textSizeId;
  root.style.setProperty("--text-scale", String(textSize.scale));
  safeSetStorageItem(APPEARANCE_STORAGE_KEYS.textSize, textSizeId);
}

function getInitialPreset(): AppearancePresetId {
  if (typeof document === "undefined") return DEFAULT_APPEARANCE_PRESET_ID;
  const storedPreset = safeGetStorageItem(APPEARANCE_STORAGE_KEYS.preset);
  if (isAppearancePresetId(storedPreset)) return storedPreset;
  const initialPreset = document.documentElement.dataset.appearance ?? null;
  if (isAppearancePresetId(initialPreset)) return initialPreset;
  return DEFAULT_APPEARANCE_PRESET_ID;
}

function getInitialTextSize(): TextSizeId {
  if (typeof document === "undefined") return DEFAULT_TEXT_SIZE_ID;
  const storedSize = safeGetStorageItem(APPEARANCE_STORAGE_KEYS.textSize);
  if (isTextSizeId(storedSize)) return storedSize;
  const initialSize = document.documentElement.dataset.textSize ?? null;
  if (isTextSizeId(initialSize)) return initialSize;
  return DEFAULT_TEXT_SIZE_ID;
}

function getInitialParrotEnabled(): boolean {
  if (typeof document === "undefined") return true;
  return document.documentElement.dataset.parrotEnabled !== "false";
}

interface AppearancePickerPanelProps {
  initialOpen?: boolean;
}

export function AppearancePickerPanel({
  initialOpen = false,
}: AppearancePickerPanelProps) {
  const [selectedPresetId, setSelectedPresetId] =
    React.useState<AppearancePresetId>(getInitialPreset);
  const [selectedSizeId, setSelectedSizeId] =
    React.useState<TextSizeId>(getInitialTextSize);
  const [parrotEnabled, setParrotEnabled] = React.useState(
    getInitialParrotEnabled
  );

  const selectedSizeIndex = TEXT_SIZES.findIndex(
    (option) => option.id === selectedSizeId
  );
  const selectedSize = TEXT_SIZES[selectedSizeIndex] ?? TEXT_SIZES[1];

  const updateParrotPreference = () => {
    const nextValue = !parrotEnabled;
    setParrotEnabled(nextValue);
    document.documentElement.dataset.parrotEnabled = String(nextValue);
    safeSetStorageItem(APPEARANCE_STORAGE_KEYS.parrotEnabled, String(nextValue));
    window.dispatchEvent(
      new CustomEvent(PARROT_PREFERENCE_EVENT, { detail: nextValue })
    );
  };

  return (
    <Popover defaultOpen={initialOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="touch-target transition-transform active:scale-[0.96]"
          aria-label="Text and motion appearance"
        >
          <span
            aria-hidden="true"
            className="text-sm font-semibold tracking-tight"
          >
            Aa
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={8}
        className="appearance-popover z-[51] w-72 rounded-lg p-3 shadow-lg"
      >
        <div className="mb-3">
          <p className="text-sm font-semibold">Appearance</p>
          <p className="text-xs text-muted-foreground">
            Reading, headings, and motion
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Typeface</p>
          <div className="grid grid-cols-2 gap-2">
            {APPEARANCE_PRESETS.map((preset) => {
              const isSelected = selectedPresetId === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-label={`${preset.name} typeface preset`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedPresetId(preset.id);
                    applyPreset(preset.id);
                  }}
                  style={{ fontFamily: `var(${preset.bodyCssVar})` }}
                  className={`flex min-h-11 items-center justify-between rounded-md border px-3 text-left text-sm transition-[background-color,border-color,transform] active:scale-[0.96] ${
                    isSelected
                      ? "border-primary/50 bg-accent"
                      : "border-border/70 hover:bg-accent/60"
                  }`}
                >
                  <span>{preset.label}</span>
                  <Check
                    aria-hidden="true"
                    className={`ml-2 h-3.5 w-3.5 shrink-0 transition-opacity ${
                      isSelected ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Text size</p>
          <div className="flex items-center justify-between rounded-md border border-border/70 p-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Decrease text size"
              onClick={() => {
                const previous = TEXT_SIZES[selectedSizeIndex - 1];
                if (!previous) return;
                setSelectedSizeId(previous.id);
                applyTextSize(previous.id);
              }}
              disabled={selectedSizeIndex <= 0}
              className="touch-target transition-transform active:scale-[0.96]"
            >
              <Minus aria-hidden="true" className="h-4 w-4" />
            </Button>
            <span
              aria-live="polite"
              className="min-w-24 text-center text-sm font-medium tabular-nums"
            >
              {selectedSize.name} · {selectedSize.pixels}px
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Increase text size"
              onClick={() => {
                const next = TEXT_SIZES[selectedSizeIndex + 1];
                if (!next) return;
                setSelectedSizeId(next.id);
                applyTextSize(next.id);
              }}
              disabled={selectedSizeIndex >= TEXT_SIZES.length - 1}
              className="touch-target transition-transform active:scale-[0.96]"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={parrotEnabled}
          onClick={updateParrotPreference}
          className="mt-4 flex min-h-11 w-full items-center justify-between rounded-md border border-border/70 px-3 text-left transition-[background-color,border-color,transform] hover:bg-accent/60 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <Bird aria-hidden="true" className="h-4 w-4" />
            Playful parrot
          </span>
          <span
            aria-hidden="true"
            className={`relative h-5 w-9 rounded-full transition-colors ${
              parrotEnabled ? "bg-primary" : "bg-muted-foreground/35"
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-background shadow-sm transition-transform ${
                parrotEnabled ? "translate-x-[18px]" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
        <p className="mt-1.5 px-1 text-xs leading-relaxed text-muted-foreground">
          Keeps the pixel parrot in the right margin on large screens.
        </p>
      </PopoverContent>
    </Popover>
  );
}
