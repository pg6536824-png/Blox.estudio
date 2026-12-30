import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthStateWithPkce,
  deleteSession,
  getRedirectUri,
  getSession,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSession,
} from './server/oauthHelpers.ts';
import {
  fetchRobloxAssetThumbnailBuffer,
  fetchRobloxProfileById,
  lookupRobloxUserId,
  searchRobloxCreatorStore,
} from './server/robloxApi.ts';

dotenv.config();

const ROBLOX_AUTHORIZE_URL = 'https://apis.roblox.com/oauth/v1/authorize';
const ROBLOX_TOKEN_URL = 'https://apis.roblox.com/oauth/v1/token';
const ROBLOX_USERINFO_URL = 'https://apis.roblox.com/oauth/v1/userinfo';
const ROBLOX_SCOPE = 'openid profile';

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

const SESSION_COOKIE_OPTS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_OPTS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

// --- 1. Public real Roblox profile & games lookup (by @username or userId) ---
app.get('/api/roblox/profile', async (req, res) => {
  const rawUsername = typeof req.query['username'] === 'string' ? req.query['username'] : '';
  const rawId = typeof req.query['userId'] === 'string' ? req.query['userId'] : '';

  try {
    let targetId: number | null = null;
    if (rawId) {
      const parsed = Number(rawId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        res.status(400).json({ error: 'ID de usuário Roblox inválido.' });
        return;
      }
      targetId = parsed;
    } else if (rawUsername) {
      const found = await lookupRobloxUserId(rawUsername);
      if (!found) {
        res.status(404).json({ error: `Usuário "@${rawUsername.replace(/^@/, '')}" não encontrado no Roblox.` });
        return;
      }
      targetId = found.id;
    } else {
      res.status(400).json({ error: 'Informe um nome de usuário ou ID do Roblox.' });
      return;
    }

    const profile = await fetchRobloxProfileById(targetId);
    res.json(profile);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar a API oficial do Roblox.';
    res.status(500).json({ error: msg });
  }
});

// --- 1b. Live Roblox Creator Store search & CORS-safe thumbnail proxy ---
app.get('/api/roblox/store/search', async (req, res) => {
  const category = typeof req.query['category'] === 'string' ? req.query['category'] : 'Model';
  const query = typeof req.query['query'] === 'string' ? req.query['query'] : '';
  const pageToken = typeof req.query['pageToken'] === 'string' ? req.query['pageToken'] : '';
  const rawSize = typeof req.query['pageSize'] === 'string' ? Number(req.query['pageSize']) : 18;
  const pageSize = Number.isFinite(rawSize) ? rawSize : 18;

  try {
    const result = await searchRobloxCreatorStore({ category, query, pageSize, pageToken });
    res.json(result);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Erro ao buscar itens na Loja do Criador do Roblox.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/roblox/store/thumb/:assetId', async (req, res) => {
  const assetId = Number(req.params['assetId']);
  if (!Number.isInteger(assetId) || assetId <= 0) {
    res.status(400).send('Invalid assetId');
    return;
  }
  try {
    const img = await fetchRobloxAssetThumbnailBuffer(assetId);
    if (!img) {
      res.status(404).send('Thumbnail not available');
      return;
    }
    res.setHeader('Content-Type', img.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(img.buffer);
  } catch {
    res.status(404).send('Thumbnail error');
  }
});

// --- 2. Optional Official Roblox OAuth 2.0 (when ROBLOX_CLIENT_ID / ROBLOX_CLIENT_SECRET are configured) ---
app.get('/api/auth/roblox/status', async (req, res) => {
  const configured = Boolean(
    process.env['ROBLOX_CLIENT_ID'] && process.env['ROBLOX_CLIENT_SECRET'],
  );
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  if (!session) {
    res.json({ configured, connected: false, redirectUri: getRedirectUri('/auth/callback') });
    return;
  }

  try {
    const numericId = Number(session.user.userId);
    const fullProfile =
      Number.isInteger(numericId) && numericId > 0
        ? await fetchRobloxProfileById(numericId)
        : null;
    res.json({
      configured,
      connected: true,
      user: session.user,
      profile: fullProfile,
      redirectUri: getRedirectUri('/auth/callback'),
    });
  } catch {
    res.json({
      configured,
      connected: true,
      user: session.user,
      profile: null,
      redirectUri: getRedirectUri('/auth/callback'),
    });
  }
});

app.get('/api/auth/roblox/url', (_req, res) => {
  const clientId = process.env['ROBLOX_CLIENT_ID'];
  if (!clientId || !process.env['ROBLOX_CLIENT_SECRET']) {
    res.status(400).json({
      error:
        'ROBLOX_CLIENT_ID e ROBLOX_CLIENT_SECRET ainda não foram configurados em Settings > Secrets.',
    });
    return;
  }

  const { state, nonce, codeChallenge } = createOAuthStateWithPkce();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_OPTS,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: ROBLOX_SCOPE,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
  });
  res.json({ url: `${ROBLOX_AUTHORIZE_URL}?${params.toString()}` });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_OPTS);

  const codeVerifier = consumeOAuthState(state, stateNonce);
  if (error || !code || !codeVerifier) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, error || 'Estado OAuth inválido ou expirado'));
    return;
  }

  try {
    const tokenResp = await fetch(ROBLOX_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env['ROBLOX_CLIENT_ID'] || '',
        client_secret: process.env['ROBLOX_CLIENT_SECRET'] || '',
        code,
        code_verifier: codeVerifier,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Falha ao obter token');
    }

    const userResp = await fetch(ROBLOX_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
      },
    });
    if (!userResp.ok) {
      throw new Error('Falha ao carregar dados do perfil Roblox');
    }
    const info = (await userResp.json()) as {
      sub: string;
      preferred_username?: string;
      nickname?: string;
      name?: string;
      picture?: string;
      profile?: string;
    };

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSession(sessionId, tokenData.access_token, {
      userId: info.sub,
      username: info.preferred_username || info.name || info.sub,
      displayName: info.nickname || info.name || info.preferred_username || 'Criador Roblox',
      picture: info.picture,
      profileUrl: info.profile,
    });

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...SESSION_COOKIE_OPTS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Roblox OAuth callback error:', err);
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Erro na troca de token com o Roblox'));
  }
});

app.post('/api/auth/roblox/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Origem não permitida' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTS);
  res.json({ ok: true });
});

// --- 3. Export complete source code as a single downloadable .txt bundle ---
const EXPORT_SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.vite', 'assets']);
const EXPORT_SKIP_FILES = new Set(['bun.lock', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']);
const EXPORT_ALLOWED_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.html', '.json', '.md']);
const MAX_EXPORT_FILE_BYTES = 512 * 1024;
const MAX_EXPORT_TOTAL_BYTES = 8 * 1024 * 1024;

function isSafeExportFileName(fileName: string): boolean {
  if (EXPORT_SKIP_FILES.has(fileName)) return false;
  if (fileName === '.env.example') return true;
  if (fileName.startsWith('.env')) return false;
  return EXPORT_ALLOWED_EXTS.has(path.extname(fileName).toLowerCase());
}

function collectSourceFiles(rootDir: string, currentDir: string, out: string[]): void {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (EXPORT_SKIP_DIRS.has(entry.name)) continue;
      collectSourceFiles(rootDir, fullPath, out);
    } else if (entry.isFile() && isSafeExportFileName(entry.name)) {
      const resolved = path.resolve(fullPath);
      if (resolved.startsWith(rootDir + path.sep)) {
        out.push(resolved);
      }
    }
  }
}

app.get('/api/export/source-txt', (_req, res) => {
  try {
    const rootDir = path.resolve('.');
    const files: string[] = [];
    collectSourceFiles(rootDir, rootDir, files);

    const chunks: string[] = [
      'BLOXFORGE STUDIO - CÓDIGO COMPLETO DO APLICATIVO',
      `Total de arquivos: ${files.length}`,
      `Gerado em: ${new Date().toISOString()}`,
      '',
    ];

    let totalBytes = 0;
    for (const filePath of files) {
      const stat = fs.statSync(filePath);
      if (stat.size > MAX_EXPORT_FILE_BYTES) continue;
      if (totalBytes + stat.size > MAX_EXPORT_TOTAL_BYTES) break;

      const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
      const content = fs.readFileSync(filePath, 'utf8');
      totalBytes += Buffer.byteLength(content, 'utf8');

      chunks.push(
        '================================================================================',
        `ARQUIVO: ${relPath}`,
        '================================================================================',
        content.replace(/\r\n/g, '\n'),
        '',
        '',
      );
    }

    const payload = chunks.join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bloxforge-studio-codigo-completo.txt"',
    );
    res.setHeader('Cache-Control', 'no-store');
    res.send(payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao gerar arquivo .txt do código.';
    res.status(500).send(msg);
  }
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BloxForge Studio server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
