import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml, stringify as yamlStringify } from 'yaml';
import { REPO_ROOT } from '../paths.js';

const STYLES_DIR = path.join(REPO_ROOT, 'references', 'styles');
const PREVIEWS_DIR = path.join(STYLES_DIR, 'previews');

export const stylesRouter = Router();

/**
 * GET /api/styles — list all registered styles with metadata.
 */
stylesRouter.get('/', (_req, res) => {
  if (!fs.existsSync(STYLES_DIR)) {
    res.json([]);
    return;
  }
  const files = fs.readdirSync(STYLES_DIR).filter((f) => f.endsWith('.yaml'));
  const styles = files.map((f) => {
    try {
      const raw = parseYaml(fs.readFileSync(path.join(STYLES_DIR, f), 'utf8')) as Record<
        string,
        unknown
      >;
      return {
        id: raw.id ?? f.replace(/\.yaml$/, ''),
        name: raw.name ?? f.replace(/\.yaml$/, ''),
        description: raw.description,
        extends: raw.extends,
        preview: raw.preview,
      };
    } catch {
      return null;
    }
  });
  res.json(styles.filter(Boolean));
});

/**
 * GET /api/styles/:id — full style YAML as JSON.
 */
stylesRouter.get('/:id', (req, res) => {
  const filePath = path.join(STYLES_DIR, `${req.params.id}.yaml`);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: `Style "${req.params.id}" not found` });
    return;
  }
  try {
    const raw = parseYaml(fs.readFileSync(filePath, 'utf8'));
    res.json(raw);
  } catch (e: unknown) {
    res.status(500).json({ error: String(e) });
  }
});

/**
 * PUT /api/styles/:id — save/update a style YAML.
 */
stylesRouter.put('/:id', (req, res) => {
  const id = req.params.id;
  if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    res.status(400).json({ error: 'Invalid style id' });
    return;
  }
  try {
    const stylePack = req.body;
    stylePack.id = id;
    fs.mkdirSync(STYLES_DIR, { recursive: true });
    fs.writeFileSync(path.join(STYLES_DIR, `${id}.yaml`), yamlStringify(stylePack));
    res.json({ ok: true, id });
  } catch (e: unknown) {
    res.status(500).json({ error: String(e) });
  }
});

/**
 * POST /api/styles/fork — fork a style.
 */
stylesRouter.post('/fork', (req, res) => {
  const { sourceId, newId } = req.body as { sourceId?: string; newId?: string };
  if (!sourceId || !newId) {
    res.status(400).json({ error: 'sourceId and newId required' });
    return;
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(newId)) {
    res.status(400).json({ error: 'Invalid newId' });
    return;
  }
  const srcPath = path.join(STYLES_DIR, `${sourceId}.yaml`);
  const destPath = path.join(STYLES_DIR, `${newId}.yaml`);
  if (!fs.existsSync(srcPath)) {
    res.status(404).json({ error: `Source style "${sourceId}" not found` });
    return;
  }
  if (fs.existsSync(destPath)) {
    res.status(409).json({ error: `Style "${newId}" already exists` });
    return;
  }
  try {
    const source = parseYaml(fs.readFileSync(srcPath, 'utf8')) as Record<string, unknown>;
    const forked = {
      id: newId,
      name: `${source.name ?? sourceId} (custom)`,
      extends: sourceId,
      description: `Custom style forked from ${sourceId}`,
      preview: source.preview ?? {},
      brief: {},
      voice: {},
      render: { theme: {}, componentPack: (source as any).render?.componentPack ?? '3b1b' },
    };
    fs.writeFileSync(destPath, yamlStringify(forked));
    res.json({ ok: true, id: newId, path: destPath });
  } catch (e: unknown) {
    res.status(500).json({ error: String(e) });
  }
});

/**
 * GET /api/styles/:id/thumb — serve the preview thumbnail.
 */
stylesRouter.get('/:id/thumb', (req, res) => {
  const thumbPath = path.join(PREVIEWS_DIR, `${req.params.id}-thumb.png`);
  if (fs.existsSync(thumbPath)) {
    res.sendFile(thumbPath);
  } else {
    res.status(404).json({ error: 'Preview not generated yet' });
  }
});

/**
 * GET /api/styles/:id/preview.mp4 — serve the preview video.
 */
stylesRouter.get('/:id/preview.mp4', (req, res) => {
  const mp4Path = path.join(PREVIEWS_DIR, `${req.params.id}.mp4`);
  if (fs.existsSync(mp4Path)) {
    res.sendFile(mp4Path);
  } else {
    res.status(404).json({ error: 'Preview not generated yet' });
  }
});
