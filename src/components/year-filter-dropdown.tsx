"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface YearFilterDropdownProps {
  selectedYear: string;
  availableYears: string[];
  getYearHref: (year: string) => string;
  onSelectYear: (year: string, event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
}

export function YearFilterDropdown({
  selectedYear,
  availableYears,
  getYearHref,
  onSelectYear,
  className,
  triggerClassName,
  menuClassName,
}: YearFilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, {
      signal: controller.signal,
    });
    document.addEventListener("keydown", handleKeyDown, {
      signal: controller.signal,
    });

    return () => controller.abort();
  }, [isOpen]);

  const options = [
    { value: "all", label: "All years" },
    ...availableYears.map((year) => ({ value: year, label: year })),
  ];

  return (
    <div ref={containerRef} className={cn("relative inline-flex", className)}>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((open) => !open)}
        className={cn("gap-2", triggerClassName)}
      >
        {selectedYear === "all" ? "All years" : selectedYear}
        <ChevronDown aria-hidden="true" className="h-4 w-4" />
      </Button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label="Filter by year"
          className={cn(
            "absolute right-0 top-full z-50 mt-1 w-36 rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none",
            menuClassName
          )}
        >
          {options.map((option) => (
            <Button
              key={option.value}
              variant={selectedYear === option.value ? "secondary" : "ghost"}
              size="sm"
              asChild
              className="w-full justify-start"
            >
              <a
                href={getYearHref(option.value)}
                rel="nofollow"
                role="menuitem"
                aria-current={
                  selectedYear === option.value ? "true" : undefined
                }
                onClick={(event) => {
                  setIsOpen(false);
                  onSelectYear(option.value, event);
                }}
              >
                {option.label}
              </a>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
