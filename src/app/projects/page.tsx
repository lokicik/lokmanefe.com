import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowUpRight, Github } from "lucide-react";
import {
  featuredProjects,
  openSourceContributions,
  type ProjectHighlight,
} from "@/lib/home-content";
import {
  absoluteUrl,
  person,
  serializeJsonLd,
  site,
  socialImage,
} from "@/lib/seo";

// Project metadata is checked into the repository and changes only on deploy.
export const revalidate = false;

const pageDescription =
  "Production web apps, AI/LLM evaluation tools, developer utilities, and open-source work built by Lokman Efe (Lokman Baturay Efe), including ReadMaxxer, House Royale, agentsurface, EvalForge, lbe.one, Neologism Engine, and Agent Duel.";

export const metadata: Metadata = {
  title: "Projects",
  description: pageDescription,
  alternates: {
    canonical: "/projects",
  },
  openGraph: {
    title: `Projects | ${site.name}`,
    description: pageDescription,
    url: "/projects",
    images: [socialImage("Projects")],
  },
  twitter: {
    card: "summary_large_image",
    title: `Projects | ${site.name}`,
    description: pageDescription,
    images: [socialImage("Projects")],
  },
};

function ProjectCard({ project }: { project: ProjectHighlight }) {
  return (
    <article
      id={project.slug}
      className="scroll-mt-24 rounded-lg border border-border bg-card/40 p-5 sm:p-6"
    >
      <div
        className={
          project.imageUrl
            ? "grid gap-5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-start sm:gap-6"
            : "space-y-3"
        }
      >
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-foreground">
              {project.href ? (
                <a
                  href={project.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                >
                  {project.name}
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                </a>
              ) : (
                project.name
              )}
            </h2>
            <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {project.category}
            </span>
          </div>

          <p className="leading-relaxed text-foreground">{project.description}</p>
          {project.details && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {project.details}
            </p>
          )}

          <div className="flex flex-wrap gap-1.5 pt-1">
            {project.stack.map((item) => (
              <span
                key={item}
                className="rounded-full bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
            {project.href && (
              <a
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
              >
                {project.href === project.githubUrl ? "Repository" : "Visit project"}
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            )}
            {project.githubUrl && project.githubUrl !== project.href && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                <Github aria-hidden="true" className="h-3.5 w-3.5" />
                Source on GitHub
              </a>
            )}
          </div>
        </div>

        {project.imageUrl && (
          <Image
            src={project.imageUrl}
            alt={project.imageAlt ?? `${project.name} product screenshot`}
            width={544}
            height={340}
            unoptimized
            className="aspect-[16/10] w-full rounded-md border border-border bg-muted object-cover shadow-sm"
          />
        )}
      </div>
    </article>
  );
}

export default function ProjectsPage() {
  const allProjects: ProjectHighlight[] = [
    ...featuredProjects,
    ...openSourceContributions,
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": absoluteUrl("/projects#webpage"),
        url: absoluteUrl("/projects"),
        name: `Projects | ${site.name}`,
        description: pageDescription,
        isPartOf: { "@id": absoluteUrl("/#website") },
        about: { "@id": person["@id"] },
        mainEntity: {
          "@type": "ItemList",
          name: `Software Projects by ${site.name} (${site.fullName})`,
          numberOfItems: allProjects.length,
          itemListElement: allProjects.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "SoftwareApplication",
              name: project.name,
              applicationCategory: project.category,
              description: project.description,
              url: project.href ?? absoluteUrl(`/projects#${project.slug}`),
              codeRepository: project.githubUrl,
              author: { "@id": person["@id"] },
            },
          })),
        },
      },
      person,
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl space-y-12 py-4">
        <header className="space-y-3 border-b border-border pb-6">
          <h1 className="text-3xl font-bold sm:text-4xl">Projects</h1>
          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
            Production web applications, LLM evaluation tools, developer
            utilities, and open-source contributions built by{" "}
            <Link
              href="/#about"
              className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              {site.name}
            </Link>{" "}
            ({site.fullName}), Software Engineer at Bottomless (YC W19).
          </p>
        </header>

        <section aria-labelledby="independent-projects" className="space-y-6">
          <h2
            id="independent-projects"
            className="text-2xl font-bold text-balance"
          >
            Shipped Products &amp; Tools
          </h2>
          <div className="space-y-6">
            {featuredProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </section>

        <section aria-labelledby="open-source-work" className="space-y-6">
          <h2
            id="open-source-work"
            className="text-2xl font-bold text-balance"
          >
            Open-Source Work at Bottomless
          </h2>
          <div className="space-y-6">
            {openSourceContributions.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </section>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          Looking for full experience and writing? See the{" "}
          <Link
            href="/"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            home portfolio
          </Link>
          ,{" "}
          <Link
            href="/writing"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            technical writing
          </Link>
          , or{" "}
          <a
            href="https://github.com/lokicik"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            github.com/lokicik
          </a>
          .
        </footer>
      </div>
    </>
  );
}
