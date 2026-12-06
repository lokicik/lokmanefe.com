---
title: "Responsive Decorative Margin SVGs in Next.js on Ultrawide Monitors (Side Rails vs. Full-Screen Background)"
date: "2026-08-18"
lastModified: "2026-12-04"
excerpt: "A single full-screen background SVG stretches and crowds content on ultrawide monitors. Use CSS Grid outer side rails beside a centered Next.js reading column so decorative SVGs stay in real margins, scroll with content, and never break layout width."
published: true
tags: ["frontend", "svg", "responsive-design", "nextjs"]
---

**For decorative margin SVGs on a Next.js blog viewed on ultrawide monitors, use CSS Grid outer side rails (`grid-cols-[minmax(0,1fr)_minmax(0,56rem)_minmax(0,1fr)]`) instead of a single full-screen background SVG.** Side rails keep illustrations strictly outside the centered reading column, scroll cleanly with the article, stay hidden on narrower screens without enough margin space, and avoid `100vw` horizontal overflow at 2560px and wider.

## Single background SVG vs. fixed margin layer vs. CSS Grid side rails

| Approach | Coordinate system | Ultrawide (2560px+) behavior | Trade-off |
| --- | --- | --- | --- |
| Single full-screen background SVG (`fixed inset-0`) | Full viewport | Scales across the whole window; illustrations drift behind text and look like wallpaper | Simplest to add, breaks across aspect ratios |
| Fixed center-anchored margin SVGs (`calc(50% - 46rem)`) | Viewport center + breakpoint (`min-[1720px]`) | Stays outside the text column, stays fixed while scrolling | Needs manual breakpoint and vertical offset tuning |
| CSS Grid outer side rails (`minmax(0,1fr) minmax(0,56rem) minmax(0,1fr)`) | Shared grid with the reading column | Illustrations live only inside real spare margin tracks and scroll with page content | Cleanest long-page editorial behavior (live on `lokmanefe.com` today) |

## The current Next.js CSS Grid side-rail layout

In Next.js App Router (`src/app/layout.tsx`), the page body uses a three-column grid where the middle column caps the reading area at `56rem` (`896px`) and the left and right `minmax(0,1fr)` tracks naturally collapse to zero on narrow screens:

```tsx
<div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,56rem)_minmax(0,1fr)]">
  <SideSvgs />
  <main
    id="main-content"
    tabIndex={-1}
    className="content-area relative z-10 col-start-2 row-start-1 w-full min-w-0 px-4 py-8 pb-16 focus:outline-none"
  >
    {children}
  </main>
</div>
```

Each rail in `SideSvgs` occupies `col-start-1` or `col-start-3`, stays hidden below `1280px`, isolates layout and paint with CSS containment, and stays out of pointer events and the accessibility tree:

```tsx
<div
  data-decorative-rail={side}
  className={`decorative-svg pointer-events-none relative row-start-1 hidden min-h-full select-none overflow-hidden [contain:layout_paint] min-[1280px]:block ${
    side === "left" ? "col-start-1" : "col-start-3"
  }`}
  aria-hidden="true"
>
  {Array.from({ length: birdCountPerSide }, (_, index) => {
    const bird = birds[index % birds.length];
    const top = (side === "left" ? 7 : 22) + index * birdSpacingRem;

    return (
      <Image
        key={`${bird.src}-${index}`}
        src={bird.src}
        alt=""
        width={160}
        height={160}
        style={{ top: `${top}rem` }}
        className={`bird-decoration absolute h-auto ${bird.className}`}
      />
    );
  })}
</div>
```

Because the rails share the grid height with `<main>`, the illustrations scroll naturally alongside long articles instead of staying pinned behind the viewport.

---

## How I got here: from wallpaper SVG to four fixed margin birds

My portfolio has birds in it. A lot of them.

The first version put ten bird drawings into one 1127 by 528 SVG and used that file as a fixed background layer:

```tsx
<div
  className="fixed inset-0 hidden lg:block"
  style={{
    backgroundImage: 'url("/untitled.svg")',
    backgroundPosition: "center bottom",
    backgroundRepeat: "no-repeat",
    backgroundSize: "contain",
    opacity: 0.25,
  }}
/>
```

It looked fine at the screen size I happened to be using. On an ultrawide monitor, it looked like bird wallpaper.

That exposed the actual bug: the illustration knew the viewport size, but it knew nothing about the content.

### Two coordinate systems

The page content has a maximum width. The background SVG did not. It scaled against the full browser window while the text stayed in a centered column.

As the viewport grew, the empty margins grew too. `background-size: contain` kept the whole composite visible, so more of its drawings appeared around every section. The same fixed arrangement also stayed behind the page while scrolling. A choice that felt restrained on a laptop became much louder at 2560 pixels wide.

I still wanted the birds. They give the site some personality, and deleting them would have solved the wrong problem.

The useful constraints were:

- Keep the illustrations outside the reading column.
- Show them only when the viewport has enough spare room.
- Keep them quiet in every color theme.
- Do not animate them or let them catch pointer events.

### Intermediate step: one fixed layer, four independent birds

Before moving to the scrolling CSS Grid side rails above, I first replaced the composite SVG with four independent drawings anchored to the viewport center (`50%`) minus half the content width:

```tsx
const marginBirds = [
  {
    src: "/bird-svgrepo-com (1).svg",
    className: "left-[max(3rem,calc(50%-46rem))] top-[18%] w-32",
  },
  {
    src: "/bird-svgrepo-com (6).svg",
    className: "right-[max(3rem,calc(50%-46rem))] top-[26%] w-32",
  },
];
```

`50%` found the center of the viewport, subtracting `46rem` placed the bird into the left margin relative to the content column, and `max(3rem, ...)` kept it from touching the browser edge. The wrapper stayed hidden below 1720 pixels:

```tsx
<div className="fixed inset-0 hidden opacity-[0.13] min-[1720px]:block">
  {marginBirds.map((bird) => (
    <img
      key={bird.src}
      src={bird.src}
      alt=""
      className={`absolute h-auto ${bird.className}`}
    />
  ))}
</div>
```

### Theme handling and accessibility stayed boring

Every color theme still treats the decoration as a single visual unit via the `decorative-svg` class, so dark themes invert the line art once at the parent level. Keeping `pointer-events: none`, `user-select: none`, and `aria-hidden="true"` ensures decorative images never enter the tab order, the accessibility tree, or click handling.

### How I verified it across viewports

| Viewport | Expected result |
| --- | --- |
| 2560 by 1440 | Margin illustrations visible strictly outside the centered reading column |
| 1440 by 900 | Illustrations visible only when outer rail width fits cleanly, hidden below breakpoint |
| 390 by 844 | Decorative rails hidden and content stacked cleanly with zero horizontal overflow |

Checking bounding rectangles at awkward viewport widths caught overlap bugs immediately, while visual inspection confirmed the page stayed calm.

### What I would reuse

A decorative background is fine when the artwork belongs to the viewport. Illustrations framing a fixed-width blog column belong to the margins around that column, so their layout tracks should share the article's grid coordinate system, hide cleanly below a sensible breakpoint, and use CSS containment so decorative art never interferes with reading performance.
