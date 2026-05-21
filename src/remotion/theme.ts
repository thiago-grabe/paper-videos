import React from 'react';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Theme schema — the closed set of visual tokens for paper-videos styles.
//
// Every hardcoded literal in src/remotion/components/*.tsx maps to exactly one
// token here. DEFAULT_THEME contains the current 3b1b values, so wiring up
// useTheme() is a zero-visual-change refactor.
// ---------------------------------------------------------------------------

export const ThemeSchema = z.object({
  colors: z.object({
    /** Video background. Current: dark navy. */
    background: z.string().default('#0e1117'),
    /** Primary text (titles, captions inactive, equation text, quote text). */
    textPrimary: z.string().default('#e6edf3'),
    /** Muted text (subtitles, past caption words). */
    textMuted: z.string().default('#8b949e'),
    /** Primary accent (caption active word, highlight borders, glow). Gold. */
    accent: z.string().default('#ffd866'),
    /** Secondary accent (quote box left border, quote box bg tint). Blue. */
    accentSecondary: z.string().default('#58a6ff'),
    /** Paper page / zoomed page content background. */
    pageBg: z.string().default('#ffffff'),
  }).default({}),

  typography: z.object({
    /** Primary font stack. */
    fontFamily: z.string().default('Inter, ui-sans-serif, system-ui, sans-serif'),
    /** Title card main heading. */
    titleSize: z.number().default(96),
    /** Title card subtitle + caption font size. */
    subtitleSize: z.number().default(36),
    /** HighlightedQuote text. */
    quoteSize: z.number().default(44),
    /** EquationCard math text. */
    equationSize: z.number().default(56),
    /** CaptionBar word size. */
    captionSize: z.number().default(36),
    /** Title card heading weight. */
    titleWeight: z.number().default(700),
    /** Body / quote / caption default weight. */
    bodyWeight: z.number().default(500),
  }).default({}),

  spacing: z.object({
    /** Primary container padding (TitleCard, EquationCard). */
    containerPadding: z.number().default(64),
    /** Interior gap between sections (title↔subtitle, equation lines). */
    sectionGap: z.number().default(24),
    /** Caption bar bottom offset. */
    captionPaddingBottom: z.number().default(56),
    /** Caption bar max width as CSS value. */
    captionMaxWidth: z.string().default('72%'),
    /** Caption pill horizontal padding. */
    captionPaddingX: z.number().default(32),
    /** Caption pill vertical padding. */
    captionPaddingY: z.number().default(20),
  }).default({}),

  shape: z.object({
    /** Base border radius (pages, images, zoomed pages). */
    borderRadius: z.number().default(8),
    /** Caption pill border radius. */
    captionRadius: z.number().default(16),
    /** Highlight / glow border width in px. */
    highlightBorderWidth: z.number().default(3),
    /** Box-shadow alpha multiplier. 0 = flat, 1 = deep shadows. */
    shadowStrength: z.number().default(0.45),
  }).default({}),

  motion: z.object({
    /** Visual block fade-in duration in frames (@ 30fps: 8 ≈ 0.27s). */
    blockFadeInFrames: z.number().default(8),
    /** Visual block fade-out duration in frames (@ 30fps: 9 ≈ 0.30s). */
    blockFadeOutFrames: z.number().default(9),
    /** TitleCard opacity fade-in frames. */
    titleFadeFrames: z.number().default(12),
    /** TitleCard spring: damping. */
    springDamping: z.number().default(18),
    /** TitleCard spring: stiffness. */
    springStiffness: z.number().default(120),
    /** TitleCard spring: mass. */
    springMass: z.number().default(0.5),
    /** CaptionBar per-word activation fade window in frames. */
    captionFadeFrames: z.number().default(3),
  }).default({}),
});

export type Theme = z.infer<typeof ThemeSchema>;

/**
 * The default theme. Values are the exact literals currently hardcoded in the
 * 8 Remotion components — wiring useTheme() with this default is a no-op.
 */
export const DEFAULT_THEME: Theme = ThemeSchema.parse({});

// ---------------------------------------------------------------------------
// Derived-value helpers
//
// Many components compute rgba() variants from the base hex tokens (dim
// overlays, glow, caption backdrop, highlight borders at various opacities).
// These helpers ensure derived values stay consistent when someone overrides
// the base color in their style YAML.
// ---------------------------------------------------------------------------

/** Parse a hex color (#rrggbb or #rgb) into [r, g, b]. */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  if (h.length === 3) {
    return [
      parseInt(h[0]! + h[0]!, 16),
      parseInt(h[1]! + h[1]!, 16),
      parseInt(h[2]! + h[2]!, 16),
    ];
  }
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/**
 * Return `rgba(r, g, b, alpha)` from a hex color and an alpha value.
 *
 * Usage: `withAlpha(theme.colors.background, 0.78)` instead of hardcoding
 * `'rgba(13, 17, 23, 0.78)'`.
 */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Standard box-shadow string used by PaperPage, HighlightedQuote, AssetImage.
 * The `strength` token controls the shadow alpha (0 = flat, 1 = very deep).
 *
 * Returns a CSS box-shadow value like `0 24px 48px rgba(0,0,0,0.45)`.
 */
export function boxShadow(strength: number): string {
  return `0 24px 48px rgba(0, 0, 0, ${strength})`;
}

// ---------------------------------------------------------------------------
// React context
// ---------------------------------------------------------------------------

const ThemeContext = React.createContext<Theme>(DEFAULT_THEME);

export const ThemeProvider = ThemeContext.Provider;

export function useTheme(): Theme {
  return React.useContext(ThemeContext);
}
