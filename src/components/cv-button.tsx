import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CVButton() {
  return (
    <div className="flex flex-col items-center gap-2">
      <a
        data-slot="button"
        href="/cv"
        download="Lokman-Efe-Software-Engineer-Resume.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants({ size: "lg" }),
          "inline-flex items-center gap-2 transition-transform active:scale-[0.96]"
        )}
      >
        <Download aria-hidden="true" className="h-4 w-4" />
        Résumé
      </a>

      <p className="text-xs text-muted-foreground">
        Last updated: December 6, 2026
      </p>
    </div>
  );
}
