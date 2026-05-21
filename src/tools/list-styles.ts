#!/usr/bin/env tsx
/**
 * list-styles — enumerate registered StylePacks with metadata.
 *
 * Usage:
 *   npm run list-styles
 *   npm run list-styles -- --detail <id>
 */

import { Command } from 'commander';
import { listStyles, loadStyle, resolveTheme } from '../lib/style.js';

const program = new Command()
  .name('list-styles')
  .description('List registered StylePacks from references/styles/')
  .option('--detail <id>', 'show full detail for one style');

program.parse();
const opts = program.opts<{ detail?: string }>();

if (opts.detail) {
  printDetail(opts.detail);
} else {
  printTable();
}

function printTable(): void {
  const styles = listStyles();
  console.log('');
  console.log('  ID              Name                Tagline');
  console.log('  ──              ────                ───────');
  for (const s of styles) {
    const tag = s.preview?.tagline ?? s.description ?? '(no description)';
    const colors = s.preview?.colors ? s.preview.colors.map(() => '●').join('') : '   ';
    console.log(`  ${s.id.padEnd(16)}${s.name.padEnd(20)}${colors.padEnd(6)} ${tag}`);
  }
  console.log('');
  console.log(`  ${styles.length} style(s) available. Use --style <id> with new-topic or fetch-paper.`);
  console.log('');
}

function printDetail(id: string): void {
  const style = loadStyle(id);
  const theme = resolveTheme(style);

  console.log('');
  console.log(`  ${style.id} — ${style.name}`);
  console.log(`  ${'─'.repeat(style.id.length + style.name.length + 3)}`);
  if (style.preview?.tagline) console.log(`  ${style.preview.tagline}`);
  if (style.extends) console.log(`  extends: ${style.extends}`);
  console.log('');

  if (style.brief) {
    console.log('  Brief:');
    if (style.brief.narrationTone) console.log(`    Tone:        ${style.brief.narrationTone}`);
    if (style.brief.teaserPattern) console.log(`    Teaser:      ${style.brief.teaserPattern}`);
    if (style.brief.narrativeStructure) console.log(`    Structure:   ${style.brief.narrativeStructure}`);
    if (style.brief.transitionStyle) console.log(`    Transitions: ${style.brief.transitionStyle}`);
    if (style.brief.avoidPatterns?.length) console.log(`    Avoid:       ${style.brief.avoidPatterns.join(', ')}`);
    console.log('');
  }

  if (style.voice) {
    console.log('  Voice:');
    if (style.voice.audioTags?.allowed?.length) console.log(`    Tags OK:     ${style.voice.audioTags.allowed.join(', ')}`);
    if (style.voice.audioTags?.forbidden?.length) {
      const f = style.voice.audioTags.forbidden;
      const shown = f.length > 8 ? f.slice(0, 8).join(', ') + `, ... (+${f.length - 8})` : f.join(', ');
      console.log(`    Tags banned: ${shown}`);
    }
    if (style.voice.audioTags) {
      const b = style.voice.audioTags;
      console.log(`    Tag budget:  ${(b.budgetNoTag ?? 0.6) * 100}% none, ${(b.budgetOneTag ?? 0.3) * 100}% one, ${(b.budgetTwoTags ?? 0.1) * 100}% two`);
    }
    if (style.voice.pacing) {
      console.log(`    Pad leading: ${style.voice.pacing.padLeading ?? 0.25}s  |  Pad trailing: ${style.voice.pacing.padTrailing ?? 0.9}s`);
    }
    console.log('');
  }

  console.log('  Render:');
  console.log(`    Pack:        ${style.render?.componentPack ?? '3b1b'}`);
  console.log(`    Background:  ${theme.colors.background}`);
  console.log(`    Accent:      ${theme.colors.accent}`);
  console.log(`    Font:        ${theme.typography.fontFamily.split(',')[0]?.trim()}`);
  console.log(`    Fade in/out: ${theme.motion.blockFadeInFrames}/${theme.motion.blockFadeOutFrames} frames`);
  console.log('');

  if (style.preview?.sampleBeat) {
    console.log('  Sample beat:');
    console.log(`    "${style.preview.sampleBeat}"`);
    console.log('');
  }
}
