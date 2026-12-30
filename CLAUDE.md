# Project: Samuel Lawrentz Personal Portfolio

Personal portfolio and blog site built with Astro 5.

## Writing Blog Posts

Before writing or editing any blog post, read **BOTH**:

1. This file (structure, routing, frontmatter, hero-image workflow).
2. **[`src/content/blog/.CLAUDE.md`](src/content/blog/.CLAUDE.md)** - the authoritative voice/style guide derived from all 30+ posts. It defines the conversational, self-deprecating voice, the 300-700 word target (900 hard max), banned AI-tell words (leverage, utilize, delve, "game changer", etc.), and the structure/punctuation rules.

Do not write from the top-level conventions alone - the voice guide is where posts actually pass or fail.

## Tech Stack

- **Framework**: Astro 5 with MDX
- **Styling**: SCSS (global.scss imports variables, heart, animations) plus scoped Astro styles
- **Package Manager**: bun
- **Deployment**: GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`)
- **Domain**: samuellawrentz.com

## Key Commands

```bash
bun install          # Install dependencies
bun run dev          # Start dev server (localhost:4321)
bun run build        # Build (runs OG image generation first via prebuild)
bun run preview      # Preview production build
bun run gen:image    # Generate a blog/figure image (packages/image-gen, needs GOOGLE_AI_API_KEY)
```

## Project Structure

```
src/
  content.config.ts   # Content collections: blog + hacks (glob loader, Zod schemas)
  content/
    blog/             # Blog posts (MDX with frontmatter)
    hacks/            # Hacks organized by category dirs (react/, neovim/, microfrontend/, philosophy/, software-philosophy/)
  pages/
    index.astro       # Home page (self-contained landing)
    blog/             # Blog listing + [...slug].astro dynamic routes
    hacks/            # Hacks hub + [...slug].astro (category listing + individual hack)
    about.astro       # About page
    about-me/         # Journey page
    projects/         # Quotes Generator
    rss.xml.ts        # RSS feed
    404.astro
  layouts/
    BaseLayout.astro  # Main layout (term bar, footer, analytics, theme init)
  components/         # IdeWindow, SEO, term/{TermBar,TermFooter,GridBg}
  styles/             # global.scss, variables.scss, heart.scss, animations.scss
scripts/
  generate-image.ts      # Wrapper around packages/image-gen for blog/figure art
  generate-og-images.cjs  # Node-canvas OG image generator (prebuild)
public/
  og-images/          # Generated OG images (PNG, not in src/ to avoid WebP conversion)
```

## Critical Conventions

- **Routing**: Uses `data.path` from frontmatter for URLs, NOT directory-derived slugs. Directory names often differ from URL paths.
- **Trailing slashes**: Always on (`trailingSlash: 'always'` in astro.config.mjs). All internal links must end with `/`.
- **Content frontmatter**: `path` field is the URL path (e.g., `/hacks/react/how-to-use-computed-state-in-react/`). Blog paths start with `/blog/`, hack paths with `/hacks/<category>/`.
- **Images**: Images in `src/` are auto-optimized to WebP. Commit large blog images (over ~200 KB) as WebP, at most 1600px wide, quality ~82. OG images go in `public/og-images/` to stay as PNG for social crawlers.
- **Hero image workflow**: Generate new blog art with `bun run gen:image "<prompt>" --output ./src/content/blog/<post-dir> --name header`. Keep prompts visual and explicitly ask for **no text** in the image. The model (`gemini-2.5-flash-image`) has no free tier: an unbilled key returns 429 with `limit: 0`, so `GOOGLE_AI_API_KEY` must be from a billed project. `image-gen` is a `file:` dependency, so `node_modules/image-gen` is a copy; after editing `packages/image-gen/src`, run `bun install` or `gen:image` keeps running the old code. If `gen:image` dies with `Cannot find package 'image-gen'`, `node_modules` is stale: run `bun install` first.
- **Theme**: Dark/light mode via `color-mode` attribute on `<html>`. Inline script in `<head>` prevents flash. No forced default - respects stored/system preference. Pages render in either theme, so verify both.
- **IdeWindow shell + design tokens**: `src/components/IdeWindow.astro` is the shared "IDE window" shell (chrome dots, tabs, status bar) used by `blog/index`, `hacks/index`, `blog/tag/[tag]`. It ALSO defines the editor tokens (`--ide-text/-dim/-faint/-border`, `--syn-red/-cyan/-green/-amber`) and helper classes (`.t-green`, `.y-key`, `.j-punc`, etc.) in an `is:global` block - which only load on pages that render the component. A page NOT using IdeWindow must self-contain its own tokens. The **homepage (`src/pages/index.astro`) no longer uses IdeWindow** - it is a self-contained "Linear-grade" landing (dark-first surface ladder, own light/dark tokens, and a per-page body background override via `body:has([data-home-canvas])`). Restyling the homepage never touches the other pages, and vice-versa.
- **Performance**: `components/Fonts.astro` self-hosts and preloads Geist (never add Google Fonts links: they block first paint). `components/Analytics.astro` loads Google Analytics (gtag, no Tag Manager) and Ahrefs after `load`. Any page not using BaseLayout must include both. Entrance animations above the fold must be transform-only, since starting at `opacity: 0` delays LCP. Canvas and other start-up JS runs after the first paint (`requestAnimationFrame(() => setTimeout(start))`). Images in `.mdx` posts go through `components/PostImage.astro` for responsive widths; `.md` posts don't.
- **Global `h1` emboss**: `global.scss` sets `h1 { text-shadow: 2px 4px ... }` sitewide. For flat/minimal headings, override with `text-shadow: none` on the specific element.
- **OG images**: Generated at prebuild time via `scripts/generate-og-images.cjs` using node-canvas, from `header.png` or `header.webp` (WebP is decoded with sharp). Output to `public/og-images/`; existing files are skipped.
- **Sass deprecation**: `@import` warnings exist in global.scss - migrate to `@use` when updating styles.
- **Frontmatter titles**: Always use double quotes around `title:` values in frontmatter (colons break YAML parsing).
- **No em-dashes**: Do not use em-dashes (`---` or `—`) in blog content. Use regular dashes or rewrite the sentence.
