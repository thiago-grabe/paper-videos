#!/usr/bin/env tsx
/**
 * fork-style — copy an existing StylePack as a starting point for a new one.
 *
 * Usage:
 *   npm run fork-style -- <source-id> <new-id>
 *
 * The forked file uses `extends: <source>` so it only needs to contain
 * overrides. If the source improves later, the fork inherits changes
 * (unless it overrides those fields).
 */

import { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml, stringify as yamlStringify } from 'yaml';
import { STYLES_DIR } from '../lib/paths.js';
import { loadStyle, StylePackSchema } from '../lib/style.js';

const program = new Command()
  .name('fork-style')
  .description('Copy a StylePack as a starting point for a new one')
  .argument('<source-id>', 'style to fork from')
  .argument('<new-id>', 'id for the new style (lowercase, hyphens, digits)');

program.parse();
const [sourceId, newId] = program.args as [string, string];

if (!sourceId || !newId) {
  console.error('Usage: npm run fork-style -- <source-id> <new-id>');
  process.exit(1);
}

if (!/^[a-z0-9][a-z0-9-]*$/.test(newId)) {
  console.error(`Invalid style id "${newId}". Use lowercase letters, digits, and hyphens.`);
  process.exit(1);
}

const destPath = path.join(STYLES_DIR, `${newId}.yaml`);
if (fs.existsSync(destPath)) {
  console.error(`Style "${newId}" already exists at ${destPath}`);
  process.exit(1);
}

// Validate source exists and loads
const source = loadStyle(sourceId);

// Build the forked style
const forked = {
  id: newId,
  name: `${source.name} (custom)`,
  extends: sourceId,
  description: `Custom style forked from ${sourceId}`,
  preview: {
    tagline: `Custom style based on ${source.name}`,
    colors: source.preview?.colors ?? ['#0e1117', '#ffd866', '#58a6ff'],
  },
  // brief, voice, render are inherited via extends — override as needed
  brief: {},
  voice: {},
  render: {
    theme: {},
    componentPack: source.render?.componentPack ?? '3b1b',
  },
};

fs.writeFileSync(destPath, yamlStringify(forked));

// Validate the result
StylePackSchema.parse(parseYaml(fs.readFileSync(destPath, 'utf8')));

console.log(
  JSON.stringify(
    {
      created: destPath,
      forkedFrom: sourceId,
      id: newId,
      hint: `Edit ${destPath} to customize. Preview with: npm run preview-style -- ${newId}`,
    },
    null,
    2,
  ),
);
