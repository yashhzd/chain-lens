import express from 'express';
import path from 'path';
import fs from 'fs';
import { analyzeTransaction, analyzeBlock } from '../core/index';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Parse JSON bodies (up to 50MB for large block data)
app.use(express.json({ limit: '50mb' }));

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Analyze transaction
app.post('/api/analyze', (req, res) => {
  try {
    const fixture = req.body;
    if (!fixture || !fixture.raw_tx) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Missing raw_tx in request body',
        },
      });
      return;
    }
    const result = analyzeTransaction(fixture);
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({
      ok: false,
      error: { code: 'ANALYSIS_ERROR', message },
    });
  }
});

// Analyze block (accepts file paths - for local use)
app.post('/api/analyze-block', (req, res) => {
  try {
    const { blkPath, revPath, xorPath } = req.body;
    if (!blkPath || !revPath || !xorPath) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Missing blkPath, revPath, or xorPath',
        },
      });
      return;
    }
    const results = analyzeBlock(blkPath, revPath, xorPath);
    res.json(results);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({
      ok: false,
      error: { code: 'BLOCK_ANALYSIS_ERROR', message },
    });
  }
});

// Serve static frontend files - check multiple possible locations
const possibleDirs = [
  path.join(__dirname, 'public'),
  path.join(__dirname, '..', 'web-ui'),
  path.join(__dirname, '..', '..', 'src', 'web', 'public'),
];

let staticDir: string | null = null;
for (const dir of possibleDirs) {
  if (fs.existsSync(dir)) {
    staticDir = dir;
    break;
  }
}

if (staticDir) {
  app.use(express.static(staticDir));

  // SPA fallback (Express 5 requires named param for catch-all)
  app.get('/{*path}', (_req, res) => {
    const indexPath = path.join(staticDir!, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send('Not found');
    }
  });
}

app.listen(PORT, () => {
  // MUST print URL to stdout - web.sh requirement
  console.log(`http://127.0.0.1:${PORT}`);
});
