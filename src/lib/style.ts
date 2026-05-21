import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml, stringify as yamlStringify } from 'yaml';
import { z } from 'zod';
import { ThemeSchema, type Theme, DEFAULT_THEME } from '../remotion/theme.js';
import { STYLES_DIR, videoFile } from './paths.js';

// ---------------------------------------------------------------------------
// StylePack schema
// ---------------------------------------------------------------------------

const PreviewSchema = z.object({
  tagline: z.string().optional(),
  colors: z.array(z.string()).max(5).optional(),
  sampleBeat: z.string().optional(),
});

const BriefLayerSchema = z.object({
  narrationTone: z.string().optional(),
  teaserPattern: z.string().optional(),
  pacingNotes: z.string().optional(),
  narrativeStructure: z.string().optional(),
  manimPatterns: z.string().optional(),
  transitionStyle: z.string().optional(),
  avoidPatterns: z.array(z.string()).optional(),
});

const AudioTagsSchema = z.object({
  allowed: z.array(z.string()).optional(),
  forbidden: z.array(z.string()).optional(),
  budgetNoTag: z.number().min(0).max(1).optional(),
  budgetOneTag: z.number().min(0).max(1).optional(),
  budgetTwoTags: z.number().min(0).max(1).optional(),
});

const VoiceLayerSchema = z.object({
  defaultVoice: z.string().optional(),
  settings: z
    .object({
      stability: z.number().optional(),
      similarity_boost: z.number().optional(),
      style: z.number().optional(),
      use_speaker_boost: z.boolean().optional(),
    })
    .optional(),
  audioTags: AudioTagsSchema.optional(),
  pacing: z
    .object({
      padLeading: z.number().optional(),
      padTrailing: z.number().optional(),
    })
    .optional(),
});

const RenderLayerSchema = z.object({
  theme: ThemeSchema.deepPartial().default({}),
  componentPack: z.string().default('3b1b'),
  capabilities: z
    .object({
      extraKinds: z.array(z.string()).optional(),
    })
    .optional(),
});

export const StylePackSchema = z.object({
  id: z.string(),
  name: z.string(),
  extends: z.string().optional(),
  description: z.string().optional(),
  preview: PreviewSchema.optional(),
  brief: BriefLayerSchema.optional(),
  voice: VoiceLayerSchema.optional(),
  render: RenderLayerSchema.optional(),
});

export type StylePack = z.infer<typeof StylePackSchema>;
export type BriefLayer = z.infer<typeof BriefLayerSchema>;
export type VoiceLayer = z.infer<typeof VoiceLayerSchema>;

// ---------------------------------------------------------------------------
// Deep merge
// ---------------------------------------------------------------------------

/**
 * Deep-merge two plain objects. Child values override parent. Arrays replace
 * (not concat). `undefined` in child does not override parent.
 */
function deepMerge<T extends Record<string, unknown>>(parent: T, child: Partial<T>): T {
  const result = { ...parent } as Record<string, unknown>;
  for (const key of Object.keys(child)) {
    const cv = (child as Record<string, unknown>)[key];
    const pv = (parent as Record<string, unknown>)[key];
    if (cv === undefined) continue;
    if (Array.isArray(cv)) {
      result[key] = cv;
    } else if (cv !== null && typeof cv === 'object' && !Array.isArray(cv) && pv !== null && typeof pv === 'object' && !Array.isArray(pv)) {
      result[key] = deepMerge(pv as Record<string, unknown>, cv as Record<string, unknown>);
    } else {
      result[key] = cv;
    }
  }
  return result as T;
}

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

/** Circular-reference guard for extends chains. */
const MAX_EXTENDS_DEPTH = 10;

function styleFilePath(id: string): string {
  return path.join(STYLES_DIR, `${id}.yaml`);
}

/**
 * Load a raw StylePack from disk without resolving `extends`.
 */
function loadRawStyle(id: string): StylePack {
  const p = styleFilePath(id);
  if (!fs.existsSync(p)) {
    throw new Error(`Style "${id}" not found at ${p}. Available: ${listStyleIds().join(', ')}`);
  }
  const raw = parseYaml(fs.readFileSync(p, 'utf8'));
  return StylePackSchema.parse(raw);
}

/**
 * Load and fully resolve a StylePack by id, applying the `extends` chain.
 */
export function loadStyle(id: string): StylePack {
  return resolveExtends(id, 0, new Set());
}

function resolveExtends(id: string, depth: number, seen: Set<string>): StylePack {
  if (depth > MAX_EXTENDS_DEPTH) {
    throw new Error(`StylePack extends chain exceeded ${MAX_EXTENDS_DEPTH} levels (circular?): ${[...seen].join(' → ')} → ${id}`);
  }
  if (seen.has(id)) {
    throw new Error(`Circular extends in StylePack chain: ${[...seen].join(' → ')} → ${id}`);
  }
  seen.add(id);

  const style = loadRawStyle(id);
  if (!style.extends) return style;

  const parent = resolveExtends(style.extends, depth + 1, seen);
  return mergeStyles(parent, style);
}

/**
 * Merge a child StylePack over a parent. The child's `id`, `name`, `extends`,
 * `description`, and `preview` always win. Layers (brief, voice, render) are
 * deep-merged.
 */
function mergeStyles(parent: StylePack, child: StylePack): StylePack {
  return {
    id: child.id,
    name: child.name,
    extends: child.extends,
    description: child.description ?? parent.description,
    preview: child.preview ?? parent.preview,
    brief: child.brief && parent.brief
      ? deepMerge(parent.brief, child.brief)
      : child.brief ?? parent.brief,
    voice: child.voice && parent.voice
      ? deepMerge(parent.voice, child.voice)
      : child.voice ?? parent.voice,
    render: child.render && parent.render
      ? deepMerge(parent.render, child.render)
      : child.render ?? parent.render,
  };
}

// ---------------------------------------------------------------------------
// Resolution from config.yaml
// ---------------------------------------------------------------------------

/**
 * Resolve a StylePack from a video's config. Loads the named style (or
 * defaults to `3b1b`), then applies any inline `styleOverride`.
 */
export function resolveStyle(config: {
  style?: string;
  styleOverride?: Record<string, unknown>;
}): StylePack {
  const baseId = config.style ?? '3b1b';
  const style = loadStyle(baseId);
  if (!config.styleOverride) return style;

  // Parse the override as a partial StylePack and merge
  const overrideParsed = StylePackSchema.partial().parse(config.styleOverride);
  return mergeStyles(style, { ...style, ...overrideParsed } as StylePack);
}

/**
 * Produce a complete Theme by merging a StylePack's render.theme over
 * DEFAULT_THEME. Every token is guaranteed to have a value.
 */
export function resolveTheme(style: StylePack): Theme {
  if (!style.render?.theme) return DEFAULT_THEME;
  const partial = style.render.theme;
  return deepMerge(DEFAULT_THEME, partial as Partial<Theme>) as Theme;
}

// ---------------------------------------------------------------------------
// Write resolved style for agent consumption
// ---------------------------------------------------------------------------

/**
 * Write the fully resolved StylePack as JSON into the video directory so
 * subagents (critic, storyteller, producer, visualizer) can read it without
 * needing the YAML loader.
 */
export function writeResolvedStyle(slug: string, style: StylePack): void {
  const p = videoFile(slug, 'resolved-style.json');
  fs.writeFileSync(p, JSON.stringify(style, null, 2));
}

// ---------------------------------------------------------------------------
// Listing
// ---------------------------------------------------------------------------

function listStyleIds(): string[] {
  if (!fs.existsSync(STYLES_DIR)) return [];
  return fs
    .readdirSync(STYLES_DIR)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => f.replace(/\.yaml$/, ''))
    .sort();
}

/**
 * List all registered styles (resolved through their extends chains).
 */
export function listStyles(): StylePack[] {
  return listStyleIds().map((id) => loadStyle(id));
}
