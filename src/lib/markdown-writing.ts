import fs from "fs";
import path from "path";
import { cache } from "react";
import matter from "gray-matter";
import sharp from "sharp";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import remarkRehype from "remark-rehype";
import { rehypeWrapTables } from "@/lib/rehype-wrap-tables";
import { contentDate } from "@/lib/content-date";

// Minimal HAST properties type used for rehype-pretty-code visitors.
type HastProps = { [key: string]: unknown; className?: string | string[] };
type HastNode = {
  tagName?: string;
  properties?: HastProps;
  children?: HastNode[];
};

type ImageDimensions = { width: number; height: number };

const localImageDimensionsCache = new Map<string, ImageDimensions>();

async function getLocalImageDimensions(
  src: string
): Promise<ImageDimensions | null> {
  const cleanSrc = src.split(/[?#]/)[0];
  if (!cleanSrc.startsWith("/") || cleanSrc.startsWith("//")) {
    return null;
  }

  let decodedSrc = cleanSrc;
  try {
    decodedSrc = decodeURIComponent(cleanSrc);
  } catch {
    // Keep original path when URI decoding fails.
  }

  const publicRoot = path.join(process.cwd(), "public");
  const filePath = path.resolve(publicRoot, decodedSrc.replace(/^\/+/, ""));
  if (!filePath.startsWith(`${publicRoot}${path.sep}`)) {
    return null;
  }

  const cached = localImageDimensionsCache.get(filePath);
  if (cached) {
    return cached;
  }

  try {
    if (!fs.existsSync(filePath)) {
      return null;
    }

    const metadata = await sharp(filePath).metadata();
    if (metadata.width && metadata.height) {
      const isRotated =
        typeof metadata.orientation === "number" &&
        metadata.orientation >= 5 &&
        metadata.orientation <= 8;
      const dimensions: ImageDimensions = isRotated
        ? { width: metadata.height, height: metadata.width }
        : { width: metadata.width, height: metadata.height };
      localImageDimensionsCache.set(filePath, dimensions);
      return dimensions;
    }
  } catch (error) {
    console.warn(`Could not read dimensions for image ${src}:`, error);
  }

  return null;
}

function rehypeAccessibleImages() {
  return async (tree: unknown) => {
    const localImageNodes: Array<{ properties: HastProps; src: string }> = [];

    const visit = (node: HastNode) => {
      if (node.tagName === "img") {
        const properties = node.properties ?? {};
        const alt =
          typeof properties.alt === "string" ? properties.alt.trim() : "";
        properties.role = "button";
        properties.tabIndex = 0;
        properties.ariaLabel = `Open image preview${alt ? `: ${alt}` : ""}`;
        if (properties.loading == null) {
          properties.loading = "lazy";
        }
        if (properties.decoding == null) {
          properties.decoding = "async";
        }
        node.properties = properties;

        if (
          typeof properties.src === "string" &&
          properties.src.startsWith("/") &&
          !properties.src.startsWith("//")
        ) {
          localImageNodes.push({ properties, src: properties.src });
        }
      }

      node.children?.forEach(visit);
    };

    visit(tree as HastNode);

    await Promise.all(
      localImageNodes.map(async ({ properties, src }) => {
        const dimensions = await getLocalImageDimensions(src);
        if (!dimensions) return;
        if (properties.width == null) {
          properties.width = dimensions.width;
        }
        if (properties.height == null) {
          properties.height = dimensions.height;
        }
      })
    );
  };
}

export type WritingType = "article" | "story";

// Optional frontmatter link on part of the title, e.g. the product the article is about.
export type TitleLink = { text: string; href: string };

function parseTitleLink(value: unknown): TitleLink | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { text, href } = value as Record<string, unknown>;
  return typeof text === "string" && typeof href === "string" ? { text, href } : undefined;
}

export type MarkdownWriting = {
  slug: string;
  title: string;
  titleLink?: TitleLink;
  date: string;
  excerpt?: string;
  description?: string;
  published: boolean;
  listed: boolean;
  tags?: string[];
  content: string;
  source: "markdown";
  createdAt: Date;
  updatedAt: Date;
  lastModified?: string;
  readingTime: number; // in minutes
  wordCount: number;
  type: WritingType;
};

export type CombinedPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
  content: string;
  source: "database" | "markdown";
  author?: { name: string | null };
  tags?: string[];
  readingTime?: number;
  wordCount?: number;
};

const writingsDirectory = path.join(process.cwd(), "content/writing");
const isProd = process.env.NODE_ENV === "production";
let cachedAllWritings: MarkdownWriting[] | null = null;
const cachedWritingsBySlug = new Map<string, MarkdownWriting>();

// Calculate reading time based on word count
function calculateReadingTime(content: string): {
  readingTime: number;
  wordCount: number;
} {
  // Remove markdown syntax and HTML tags for accurate word count
  const cleanContent = content
    .replace(/!\[.*?\]\(.*?\)/g, "") // Remove images
    .replace(/\[.*?\]\(.*?\)/g, "") // Remove links (keep text)
    .replace(/```[\s\S]*?```/g, "") // Remove code blocks
    .replace(/`.*?`/g, "") // Remove inline code
    .replace(/#{1,6}\s/g, "") // Remove headers
    .replace(/[*_~`]/g, "") // Remove markdown formatting
    .replace(/<[^>]*>/g, "") // Remove HTML tags
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();

  const words = cleanContent.split(" ").filter((word) => word.length > 0);
  const wordCount = words.length;

  // Average reading speed is 200-250 words per minute, using 225
  const readingTime = Math.ceil(wordCount / 225);

  return { readingTime: Math.max(1, readingTime), wordCount };
}

// Get all unique tags from posts
export function getAllTags(posts: MarkdownWriting[]): string[] {
  const tagSet = new Set<string>();
  posts.forEach((post) => {
    if (post.tags) {
      post.tags.forEach((tag) => tagSet.add(tag));
    }
  });
  return Array.from(tagSet).sort();
}

// Get posts grouped by year and month for archive
export function getWritingsArchive(posts: MarkdownWriting[]): {
  [year: string]: { [month: string]: MarkdownWriting[] };
} {
  const archive: { [year: string]: { [month: string]: MarkdownWriting[] } } =
    {};

  posts.forEach((post) => {
    const year = post.createdAt.getFullYear().toString();
    const month = post.createdAt.toLocaleDateString("en-US", { month: "long" });

    if (!archive[year]) archive[year] = {};
    if (!archive[year][month]) archive[year][month] = [];

    archive[year][month].push(post);
  });

  return archive;
}

// Find related posts based on tags
export function getRelatedWritings(
  currentPost: MarkdownWriting,
  allPosts: MarkdownWriting[],
  limit: number = 3
): MarkdownWriting[] {
  if (!currentPost.tags || currentPost.tags.length === 0) {
    return [];
  }

  const otherPosts = allPosts.filter(
    (post) =>
      post.slug !== currentPost.slug && post.published && post.listed
  );

  // Calculate similarity score based on shared tags
  const postsWithScore = otherPosts.map((post) => {
    if (!post.tags || post.tags.length === 0) {
      return { post, score: 0 };
    }

    const sharedTags = post.tags.filter((tag) =>
      currentPost.tags?.includes(tag)
    );
    const score =
      sharedTags.length /
      Math.max(post.tags.length, currentPost.tags?.length || 0);

    return { post, score };
  });

  return postsWithScore
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.post);
}

async function getMarkdownFiles(
  directory: string,
  type: WritingType
): Promise<MarkdownWriting[]> {
  try {
    // Check if directory exists
    if (!fs.existsSync(directory)) {
      return [];
    }

    const fileNames = fs.readdirSync(directory);
    const markdownFiles = fileNames.filter((name) => name.endsWith(".md"));

    const writings: MarkdownWriting[] = [];

    for (const fileName of markdownFiles) {
      const fullPath = path.join(directory, fileName);
      const fileContents = fs.readFileSync(fullPath, "utf8");
      const { data, content } = matter(fileContents);

      // Generate slug from filename
      const slug = fileName.replace(/\.md$/, "");

      // Get file stats for dates
      const stats = fs.statSync(fullPath);

      // Calculate reading time and word count
      const { readingTime, wordCount } = calculateReadingTime(content);

      writings.push({
        slug,
        title: data.title || slug,
        titleLink: parseTitleLink(data.titleLink),
        date: data.date || stats.birthtime.toISOString().split("T")[0],
        excerpt: data.excerpt,
        description: data.description,
        published: data.published !== false, // Default to true
        listed: data.listed !== false,
        tags: data.tags || [],
        content,
        source: "markdown",
        createdAt: data.date ? new Date(data.date) : stats.birthtime,
        updatedAt: stats.mtime,
        lastModified: contentDate(data.lastModified),
        readingTime,
        wordCount,
        type,
      });
    }

    return writings;
  } catch (error) {
    console.error(`Error reading markdown ${type}s:`, error);
    return [];
  }
}

type GetWritingsOptions = {
  includeUnpublished?: boolean;
  includeUnlisted?: boolean;
};

const readAllWritings = cache(async (): Promise<MarkdownWriting[]> => {
  if (isProd && cachedAllWritings) {
    return cachedAllWritings;
  }

  const articles = await getMarkdownFiles(
    path.join(writingsDirectory, "articles"),
    "article"
  );
  const stories = await getMarkdownFiles(
    path.join(writingsDirectory, "stories"),
    "story"
  );

  // Sort by date (newest first)
  const allWritings = [...articles, ...stories].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );

  if (isProd) {
    cachedAllWritings = allWritings;
    for (const writing of allWritings) {
      cachedWritingsBySlug.set(writing.slug, writing);
    }
  }

  return allWritings;
});

const getWritingsByFlags = cache(
  async (
    includeUnpublished: boolean,
    includeUnlisted: boolean
  ): Promise<MarkdownWriting[]> => {
    const allWritings = await readAllWritings();
    return allWritings.filter(
      (writing) =>
        (includeUnpublished || writing.published) &&
        (includeUnlisted || writing.listed)
    );
  }
);

export async function getWritings(
  options: GetWritingsOptions = {}
): Promise<MarkdownWriting[]> {
  return getWritingsByFlags(
    Boolean(options.includeUnpublished),
    Boolean(options.includeUnlisted)
  );
}

export const getWritingBySlug = cache(
  async (slug: string): Promise<MarkdownWriting | null> => {
    if (isProd && cachedWritingsBySlug.has(slug)) {
      return cachedWritingsBySlug.get(slug) ?? null;
    }

    const articlesPath = path.join(writingsDirectory, "articles", `${slug}.md`);
    const storiesPath = path.join(writingsDirectory, "stories", `${slug}.md`);

    let fullPath: string | null = null;
    let type: WritingType | null = null;

    if (fs.existsSync(articlesPath)) {
      fullPath = articlesPath;
      type = "article";
    } else if (fs.existsSync(storiesPath)) {
      fullPath = storiesPath;
      type = "story";
    }

    if (!fullPath || !type) {
      return null;
    }

    try {
      const fileContents = fs.readFileSync(fullPath, "utf8");
      const { data, content } = matter(fileContents);
      const stats = fs.statSync(fullPath);

      // Calculate reading time and word count
      const { readingTime, wordCount } = calculateReadingTime(content);

      const writing: MarkdownWriting = {
        slug,
        title: data.title || slug,
        titleLink: parseTitleLink(data.titleLink),
        date: data.date || stats.birthtime.toISOString().split("T")[0],
        excerpt: data.excerpt,
        description: data.description,
        published: data.published !== false,
        listed: data.listed !== false,
        tags: data.tags || [],
        content,
        source: "markdown",
        createdAt: data.date ? new Date(data.date) : stats.birthtime,
        updatedAt: stats.mtime,
        lastModified: contentDate(data.lastModified),
        readingTime,
        wordCount,
        type,
      };

      if (isProd) {
        cachedWritingsBySlug.set(slug, writing);
      }

      return writing;
    } catch (error) {
      console.error(`Error reading markdown writing by slug ${slug}:`, error);
      return null;
    }
  }
);

export async function renderMarkdownContent(content: string): Promise<string> {
  try {
    const result = await remark()
      .use(remarkGfm)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeAccessibleImages)
      .use(rehypeWrapTables)
      .use(rehypePrettyCode, {
        theme: "github-dark-dimmed",
        keepBackground: true,
        defaultLang: "plaintext",
        onVisitLine(node: { children?: Array<unknown> } | unknown) {
          // Prevent lines from collapsing in `display: grid` mode, and allow empty
          // lines to be copy/pasted
          const n = node as { children?: Array<Record<string, unknown>> };
          if (!n.children) return;

          if (n.children.length === 0) {
            n.children = [{ type: "text", value: " " }];
          }
        },
        onVisitHighlightedLine(node: unknown) {
          const n = node as { properties?: Record<string, unknown> & { className?: unknown } };

          // Ensure properties exists as an object
          if (!n.properties || typeof n.properties !== "object") {
            n.properties = {} as Record<string, unknown> & { className?: unknown };
          }

          // Normalize className to an array of strings
          const props = n.properties as HastProps;
          const rawClass = props.className;
          if (Array.isArray(rawClass)) {
            rawClass.push("highlighted");
          } else if (typeof rawClass === "string") {
            props.className = [rawClass, "highlighted"];
          } else {
            props.className = ["highlighted"];
          }
        },
        onVisitHighlightedChars(node: unknown) {
          const n = node as { properties?: Record<string, unknown> };
          if (!n.properties || typeof n.properties !== "object") {
            n.properties = {} as HastProps;
          }
          (n.properties as HastProps).className = ["word"];
        },
      })
      .use(rehypeStringify, { allowDangerousHtml: true })
      .process(content);

    return result.toString();
  } catch (error) {
    console.error("Error rendering markdown:", error);
    return "";
  }
}
