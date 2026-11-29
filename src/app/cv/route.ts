import { readFile } from "node:fs/promises";
import path from "node:path";

// Resume PDF ships with each deploy; Vercel purges edge cache on deploy.
export const dynamic = "force-static";
export const revalidate = false;

export async function GET() {
  try {
    const pdfPath = path.join(
      process.cwd(),
      "public",
      "Lokman-Efe-Software-Engineer-Resume.pdf"
    );
    const pdf = await readFile(pdfPath);

    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'inline; filename="Lokman-Efe-Software-Engineer-Resume.pdf"',
        "Cache-Control": "public, max-age=0, s-maxage=31536000, must-revalidate",
      },
    });
  } catch {
    return new Response("CV file not found", {
      status: 404,
      headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" },
    });
  }
}
