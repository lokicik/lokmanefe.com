import { site } from "@/lib/seo";

export const CONTACT_EMAIL = site.email;
export const socialLinks = site.profiles;

export const hero = {
  name: site.name,
  title: site.jobTitle,
  tagline:
    "High-agency full-stack engineer shipping production SaaS products, AI/RAG workflows, and the integrations behind them.",
  currentRole: "Software Engineer at Bottomless (YC W19)",
  availability: "Based in Turkey · open to selective remote opportunities",
};

export const workflow = [
  "I use coding agents to move faster, but I still own the work. I set the scope and architecture, review every diff, and verify the result with tests and telemetry before it ships. My workflow keeps changing as better tools appear; I test them on real work and keep the ones that earn a place.",
];

export interface ExperienceEntry {
  company: string;
  role: string;
  stack: string;
  location: string;
  period: string;
  url?: string;
  bullets: string[];
}

export const experience: ExperienceEntry[] = [
  {
    company: "Bottomless (YC W19)",
    role: "Software Engineer",
    stack: "TypeScript, Electron, Node.js, Next.js",
    location: "Remote",
    period: "Jun 2026 - Present",
    url: "https://agentduel.com",
    bullets: [
      "Developed Agent Duel (agentduel.com), an open-source desktop app where two coding agents solve the same task side by side and blind human votes rank coding models on a public leaderboard.",
      "Ported Agent Duel to Windows and owned its releases and in-app updates for macOS, Windows, and Linux.",
      "Cut LLM inference cost per chat by 33% by fixing prompt changes that broke caching mid-chat and pruning stale tool output, unblocking new user onboarding.",
      "Led growth and user support for Agent Duel, building download and sign-in funnel tracking across the website and desktop app and reaching out to every new signup.",
      "Audited how AI answer engines describe Agent Duel and fixed the gaps with structured data and directory listings.",
      "Built a tool that compares MCP server behavior before and after each PR, catching agentic behavioral regressions and bugs that open-source maintainers then fixed.",
    ],
  },
  {
    company: "Beefair.ai",
    role: "Founding Engineer",
    stack: "Next.js, React Native, TypeScript",
    location: "Remote",
    period: "Dec 2025 – Apr 2026",
    bullets: [
      "Built and launched the web app from scratch in Next.js, owning frontend architecture, Figma-to-production implementation, and MVP release readiness.",
      "Maintained and stabilized the React Native mobile app through bug triage, fixes, and cross-platform flow alignment across ongoing feature work.",
      "Worked directly with backend, product, and management to shape MVP scope, resolve launch blockers, and align web/mobile user flows.",
    ],
  },
  {
    company: "Mlabs.vc",
    role: "Full-Stack Engineer",
    stack: "Next.js, Python, TypeScript",
    location: "Remote",
    period: "Nov 2025 – Jan 2026",
    bullets: [
      "Worked across Prymatica, 1Lookup, and 1Capture, shipping full-stack features in a fast-moving async environment.",
      "Built Stripe billing flows for 1Capture, including trial pages, pricing changes, revenue-based subscriptions, and production-facing UI/UX fixes.",
      "Built Python automation for Prymatica to generate outbound email templates and support lead-generation workflows.",
    ],
  },
  {
    company: "CompanyDNA AI",
    role: "Backend Engineer",
    stack: "Node.js, Python, GraphQL, AWS",
    location: "Remote",
    period: "Apr 2024 – Sep 2025",
    bullets: [
      "Integrated 30+ third-party platforms using OAuth2/Nango, handling auth, data sync, rate limits, pagination, schema design, and API documentation.",
      "Built multitenant RAG/data retrieval workflows with indexing, BM25/ranking logic, vector search flows, and evaluation pipelines for AI-assisted product features.",
      "Created OpenAPI documentation and a Stripe-like API key system to expose platform capabilities to external users.",
    ],
  },
  {
    company: "CTO Lab",
    role: "AI Product Engineer",
    stack: "React, TypeScript, Electron",
    location: "Remote",
    period: "Jan 2024 – Apr 2024",
    bullets: [
      "Helped build LingoEdit, an editor-based AI translation app that launched #2 on Product Hunt.",
      "Built new editor types including a voice-AI dictation editor, integrated multiple AI providers, and ported the web app to an Electron desktop app.",
    ],
  },
  {
    company: "Cosmos",
    role: "AI Engineer",
    stack: "Python, OpenCV, YOLO, Linux",
    location: "Onsite",
    period: "Dec 2023 – Jun 2024",
    bullets: [
      "Built computer-vision and OCR pipelines with Python, OpenCV, YOLO, Roboflow, Tesseract, PaddleOCR, EasyOCR, and Linux-based ML workflows.",
      "Processed 20,000+ labeled records and contributed to multimodal AI and edge-AI prototypes using camera input, sensors, Jetson Nano, and Arduino.",
    ],
  },
];

export interface ProjectHighlight {
  slug: string;
  name: string;
  description: string;
  category: string;
  stack: string[];
  href?: string;
  githubUrl?: string;
  imageUrl?: string;
  imageAlt?: string;
  featured?: boolean;
  details?: string;
}

export const featuredProjects: ProjectHighlight[] = [
  {
    slug: "readmaxxer",
    name: "ReadMaxxer",
    category: "Production Web App",
    stack: ["Next.js", "TypeScript", "Subscriptions", "Adaptive Training"],
    href: "https://www.readmaxxer.com/",
    imageUrl: "/projects/readmaxxer.webp",
    imageAlt: "ReadMaxxer speed-reading training dashboard",
    featured: true,
    description:
      "Built and shipped a production web app for benchmarking and training visual speed through six interactive exercises, with server-authoritative scoring, adaptive workouts, accounts, and subscriptions.",
    details:
      "Designed end-to-end with server-side score validation, user accounts, progression logic that adapts exercise difficulty to recent benchmarks, and recurring subscriptions.",
  },
  {
    slug: "house-royale",
    name: "House Royale",
    category: "Multiplayer ML Game",
    stack: ["Next.js", "TypeScript", "WebSockets", "Firebase", "Python ML"],
    href: "https://www.houseroyale.fun/",
    imageUrl: "/projects/houseroyale_ss1.webp",
    imageAlt: "House Royale property price guessing game",
    featured: true,
    description:
      "Built an end-to-end multiplayer game where players compete against trained models to estimate prices from real Turkish property listings, including scraped data, live lobbies, and instant scoring.",
    details:
      "Combines real-time WebSocket lobbies, Firebase authentication, scraped Turkish real-estate datasets, and 9 trained ML models served behind a dedicated Python inference service.",
  },
  {
    slug: "agentsurface",
    name: "agentsurface",
    category: "Developer Tool",
    stack: ["TypeScript", "OpenAPI", "Static Analysis", "Agent Tooling"],
    href: "https://agentsurface.vercel.app/",
    imageUrl: "/projects/agentsurface.webp",
    imageAlt: "agentsurface OpenAPI readiness report",
    featured: true,
    description:
      "Built a scanner that scores how well coding agents can work with an OpenAPI spec, returning a 0-100 rating and a ranked, fix-by-fix report across six categories.",
    details:
      "Inspects OpenAPI schemas for ambiguities, missing examples, poor error definitions, and oversized payloads that trip up autonomous coding agents.",
  },
  {
    slug: "evalforge",
    name: "EvalForge",
    category: "LLM Evaluation Platform",
    stack: ["TypeScript", "LLM Evaluation", "Prompt Versioning", "Weighted Rubrics"],
    imageUrl: "/projects/evalforge.webp",
    imageAlt: "EvalForge prompt evaluation workflow",
    description:
      "Built a prompt evaluation platform for versioning prompts, running curated test cases, scoring outputs with weighted rubrics, and comparing revisions over time.",
    details:
      "Tracks prompt iterations side by side against reusable evaluation sets so teams can measure regressions before shipping model or prompt changes.",
  },
  {
    slug: "lbe-one",
    name: "lbe.one",
    category: "Infrastructure / Permalinks",
    stack: ["TypeScript", "Permalinks", "Analytics", "Access Control"],
    href: "https://lbe.one/",
    imageUrl: "/projects/lbe-one.webp",
    imageAlt: "lbe.one privacy-minimized route analytics",
    description:
      "Built a personal permalink control plane with immutable routes, revision history, privacy-minimized analytics, validated imports, and authenticated management.",
    details:
      "Keeps external links stable with explicit revision history and lightweight route metrics without third-party tracking scripts.",
  },
  {
    slug: "gdg-on-campus-trakya",
    name: "GDG On Campus Trakya",
    category: "Community Event Platform",
    stack: ["Next.js", "TypeScript", "Real-Time Quizzes", "Admin Workflows"],
    href: "https://www.gdgoncampustu.com/",
    imageUrl: "/projects/gdg-on-campus-trakya.webp",
    imageAlt: "GDG On Campus Trakya community website",
    description:
      "Built and operated a production community platform that handled 2,000+ visitors in three days and 200+ concurrent users during a live event across registrations, interactive experiences, and admin workflows.",
    details:
      "Supported live audience games, registration management, and real-time event operations for GDG On Campus Trakya University.",
  },
  {
    slug: "neologism-engine",
    name: "Neologism Engine",
    category: "Rust / WebAssembly Tool",
    stack: ["Rust", "WebAssembly", "TypeScript", "Phonotactics"],
    href: "https://github.com/lokicik/neologism-engine",
    githubUrl: "https://github.com/lokicik/neologism-engine",
    imageUrl: "/projects/neologism-engine.webp",
    imageAlt: "Neologism Engine name generation interface",
    description:
      "Built a client-side naming tool that generates and ranks brand, sci-fi, and fantasy names with phonotactic filters, semantic matching, and a Rust/WebAssembly engine.",
    details:
      "Runs entirely in the browser via WebAssembly for instant candidate generation and linguistic filtering without backend round-trips.",
  },
];

export const openSourceContributions = [
  {
    slug: "agent-duel",
    name: "Agent Duel (Bottomless)",
    category: "Open-Source Desktop App",
    stack: ["TypeScript", "Electron", "Git Worktrees", "OpenCode", "Windows"],
    href: "https://agentduel.com",
    githubUrl: "https://github.com/bottomless/agent-duel",
    description:
      "Open-source desktop app by Bottomless (YC W19) for blinded head-to-head coding-agent battles in isolated Git worktrees, with single-agent mode, free inference, and a public Elo leaderboard.",
    details:
      "Ported Agent Duel to Windows, owned its releases and in-app updates for macOS, Windows, and Linux, and cut its inference cost per chat by 33%.",
  },
];

export interface EducationEntry {
  school: string;
  degree: string;
  gpa: string;
  location: string;
  period: string;
  bullets: string[];
}

export const education: EducationEntry = {
  school: "Trakya University",
  degree: "B.S. in Computer Engineering",
  gpa: "GPA: 3.42 / 4.00",
  location: "Edirne, Turkey",
  period: "2022 – 2026",
  bullets: [
    "Led student technical teams of 20+ to 50 people on university automation projects, including digital attendance, student affairs workflows, and reporting systems.",
    "Software Team Lead at GDG On Campus TÜ; built live event systems and organized AI/RAG workshops for the student developer community.",
  ],
};
