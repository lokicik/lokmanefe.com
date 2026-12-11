import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  FileUser,
  Github,
  Linkedin,
  Swords,
} from "lucide-react";
import { site } from "@/lib/seo";

export const metadata: Metadata = {
  title: "DevFest",
  description:
    "Links from Lokman Efe's DevFest talk: LinkedIn, Agent Duel, the CV builder, GitHub and Hacker News.",
  alternates: {
    canonical: "/devfest",
  },
  // A link hub for the talk audience, not content worth indexing.
  robots: { index: false, follow: true },
};

function profileHref(label: string) {
  const profile = site.profiles.find((p) => p.label === label);
  if (!profile) throw new Error(`Missing ${label} profile in site.profiles`);
  return profile.href;
}

type TalkLink = {
  label: string;
  description: string;
  href: string;
  /** A Lucide icon, or a short text mark for sites without one (Hacker News's "Y"). */
  icon: LucideIcon | string;
  external: boolean;
};

const links: TalkLink[] = [
  {
    label: "LinkedIn",
    description: "Connect with me",
    href: profileHref("LinkedIn"),
    icon: Linkedin,
    external: true,
  },
  {
    label: "Agent Duel",
    description: "Blind coding-agent battles, open source",
    href: "https://agentduel.com",
    icon: Swords,
    external: true,
  },
  {
    label: "CV builder",
    description: "Edit a résumé and download it as a PDF",
    href: "/cv/editor",
    icon: FileUser,
    external: false,
  },
  {
    label: "GitHub",
    description: "My code and side projects",
    href: profileHref("GitHub"),
    icon: Github,
    external: true,
  },
  {
    label: "Hacker News",
    description: "Tech news and discussion from Y Combinator",
    href: "https://news.ycombinator.com/",
    icon: "Y",
    external: true,
  },
];

const linkClass =
  "group flex min-h-16 items-center gap-4 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function LinkContent({ link }: { link: TalkLink }) {
  const Icon = link.icon;
  const Arrow = link.external ? ArrowUpRight : ArrowRight;
  return (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        {typeof Icon === "string" ? (
          <span aria-hidden="true" className="text-lg font-bold leading-none">
            {Icon}
          </span>
        ) : (
          <Icon aria-hidden="true" className="h-5 w-5" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">{link.label}</span>
        <span className="block text-sm text-muted-foreground">{link.description}</span>
      </span>
      <Arrow
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none"
      />
    </>
  );
}

export default function DevFestPage() {
  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="text-center">
        <Image
          src="/images/lokman-baturay-efe-avatar.webp"
          alt={site.fullName}
          width={96}
          height={96}
          sizes="96px"
          priority
          unoptimized
          className="mx-auto mb-4 h-24 w-24 rounded-full border border-border object-cover"
        />
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-primary">
          DevFest
        </p>
        <h1 className="mb-1 text-4xl font-bold">{site.name}</h1>
        <p className="text-muted-foreground">Software Engineer at Bottomless (YC W19)</p>
      </div>

      <ul className="mt-8 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            {link.external ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                <LinkContent link={link} />
              </a>
            ) : (
              <Link href={link.href} className={linkClass}>
                <LinkContent link={link} />
              </Link>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link
          href="/"
          className="rounded-sm font-medium underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          More on lokmanefe.com
        </Link>
      </p>
    </div>
  );
}
