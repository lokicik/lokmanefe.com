"use client";

import { useEffect } from "react";

// Last resort when an error escapes every SafeBoundary. Replaces Next.js's
// default "Application error" screen so visitors and crawlers still get the
// name, a way back in, and (in data-client-error) what went wrong.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Lokman Efe | Software Engineer</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: "#0a0a0a",
          color: "#ededed",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          textAlign: "center",
          padding: "1.5rem",
        }}
      >
        <main style={{ maxWidth: "32rem" }}>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 0.5rem" }}>Lokman Efe</h1>
          <p style={{ margin: "0 0 1.5rem", opacity: 0.8 }}>
            Software engineer. This page failed to load in your browser.
          </p>
          <p style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap", margin: 0 }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                font: "inherit",
                padding: "0.6rem 1.1rem",
                borderRadius: "0.5rem",
                border: "1px solid #3f3f46",
                background: "#ededed",
                color: "#0a0a0a",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a href="/cv" style={{ color: "#ededed", padding: "0.6rem 0" }}>
              Résumé (PDF)
            </a>
          </p>
          <span hidden data-client-error={`global: ${error.message}`} />
        </main>
      </body>
    </html>
  );
}
