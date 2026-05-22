#!/usr/bin/env tsx
/**
 * preview-style — render a 10-second sample clip showcasing a style's visual identity.
 *
 * Usage:
 *   npm run preview-style -- <style-id>
 *
 * Produces:
 *   references/styles/previews/<id>.mp4     (10s, 1920x1080)
 *   references/styles/previews/<id>-thumb.png (frame 30 = title card at full opacity)
 *
 * The preview is self-contained: no paper, no narration audio, no Manim.
 * It uses a synthetic manifest with 5 beats showing title card, equation,
 * and pause — enough to showcase colors, fonts, spacing, shadows, and
 * transition timing.
 */

import { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { loadStyle, resolveTheme } from '../lib/style.js';
import { STYLES_DIR } from '../lib/paths.js';
import type { ManifestForCore, Equations, VisualBlock, VoiceBeat } from '../remotion/compositions/PaperExplainerCore.js';

const program = new Command()
  .name('preview-style')
  .description('Render a 10-second sample clip for a StylePack')
  .argument('<style-id>')
  .option('--fps <n>', 'frames per second', '30');

program.parse();
const opts = program.opts<{ fps: string }>();
const [styleId] = program.args as [string];
const fps = Number(opts.fps);
const totalFrames = fps * 10; // 10 seconds

// ---------------------------------------------------------------------------
// 1. Load and resolve the style
// ---------------------------------------------------------------------------

const style = loadStyle(styleId);
const theme = resolveTheme(style);
console.log(`Previewing style: ${style.name} (${styleId})`);

// ---------------------------------------------------------------------------
// 2. Build synthetic manifest
// ---------------------------------------------------------------------------

const beats: Array<{ startSec: number; endSec: number; visual: VisualBlock['visual']; desc: string }> = [
  { startSec: 0, endSec: 2.5, visual: { kind: 'titleCard', text: 'Style Preview', subtitle: style.preview?.tagline ?? style.name }, desc: 'Title card' },
  { startSec: 2.5, endSec: 5.5, visual: { kind: 'equationCard', equationId: 'preview-eq', reveal: 'all' as const }, desc: 'Equation' },
  { startSec: 5.5, endSec: 6.5, visual: { kind: 'pause' }, desc: 'Breath' },
  { startSec: 6.5, endSec: 8.5, visual: { kind: 'titleCard', text: style.name, subtitle: `paper-videos · ${styleId}` }, desc: 'Style name card' },
  { startSec: 8.5, endSec: 10, visual: { kind: 'pause' }, desc: 'Closing breath' },
];

const visualBlocks: VisualBlock[] = beats.map((b, i) => ({
  id: `vb-${String(i + 1).padStart(3, '0')}`,
  startFrame: Math.round(b.startSec * fps),
  durationFrames: Math.round((b.endSec - b.startSec) * fps),
  description: b.desc,
  visual: b.visual,
}));

// Silent voice beats (no audio files)
const voice: VoiceBeat[] = beats.map((b, i) => ({
  id: `beat-${String(i + 1).padStart(3, '0')}`,
  startFrame: Math.round(b.startSec * fps),
  durationFrames: Math.round((b.endSec - b.startSec) * fps),
  audioFile: null,
  timestampsFile: null,
  text: b.desc,
}));

const manifest: ManifestForCore = {
  slug: `preview-${styleId}`,
  paperTitle: style.name,
  fps,
  resolution: { width: 1920, height: 1080 },
  schemaVersion: 2,
  captions: false,
  voice,
  visualBlocks,
};

const equations: Equations = [
  { id: 'preview-eq', latex: 'E = mc^2', display: 'block', context: 'Style preview' },
];

// ---------------------------------------------------------------------------
// 3. Set up temporary public dir with manifest + theme + equations
// ---------------------------------------------------------------------------

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `style-preview-${styleId}-`));
fs.writeFileSync(path.join(tmpDir, 'manifest.json'), JSON.stringify(manifest));
fs.writeFileSync(path.join(tmpDir, 'equations.json'), JSON.stringify(equations));
fs.writeFileSync(path.join(tmpDir, 'assets-index.json'), '{}');
fs.writeFileSync(path.join(tmpDir, 'manim-durations.json'), '{}');
fs.writeFileSync(path.join(tmpDir, 'manim-last-frames.json'), '{}');
fs.writeFileSync(path.join(tmpDir, 'theme.json'), JSON.stringify(theme));

// ---------------------------------------------------------------------------
// 4. Bundle + render
// ---------------------------------------------------------------------------

const here = path.dirname(fileURLToPath(import.meta.url));
const remotionEntry = path.resolve(here, '..', 'remotion', 'index.ts');

console.log('Bundling Remotion...');
const serveUrl = await bundle({
  entryPoint: remotionEntry,
  publicDir: tmpDir,
  webpackOverride: (config) => config,
});

console.log('Selecting composition...');
const composition = await selectComposition({
  serveUrl,
  id: 'PaperExplainer',
  inputProps: { slug: `preview-${styleId}` },
});

const previewsDir = path.join(STYLES_DIR, 'previews');
fs.mkdirSync(previewsDir, { recursive: true });

const mp4Out = path.join(previewsDir, `${styleId}.mp4`);
console.log(`Rendering ${totalFrames} frames (${totalFrames / fps}s) → ${mp4Out}`);

await renderMedia({
  composition: { ...composition, durationInFrames: totalFrames, width: 1920, height: 1080, fps },
  serveUrl,
  codec: 'h264',
  outputLocation: mp4Out,
  inputProps: { slug: `preview-${styleId}` },
  concurrency: 4,
  onProgress: ({ progress }) => {
    process.stdout.write(`\rrendering ${(progress * 100).toFixed(1)}%   `);
  },
});
process.stdout.write('\n');

// Render thumbnail (frame 30 = title card at full opacity after fade-in)
const thumbOut = path.join(previewsDir, `${styleId}-thumb.png`);
console.log(`Rendering thumbnail → ${thumbOut}`);
await renderStill({
  composition: { ...composition, durationInFrames: totalFrames, width: 1920, height: 1080, fps },
  serveUrl,
  output: thumbOut,
  inputProps: { slug: `preview-${styleId}` },
  frame: 30,
});

// Cleanup temp dir
fs.rmSync(tmpDir, { recursive: true, force: true });

const stat = fs.statSync(mp4Out);
console.log(
  JSON.stringify({ styleId, mp4: mp4Out, thumb: thumbOut, sizeBytes: stat.size }, null, 2),
);
