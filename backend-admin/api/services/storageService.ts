const fs = require('fs/promises');
const path = require('path');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');

function findProjectRoot() {
  if (process.env.PROJECT_ROOT) return path.resolve(process.env.PROJECT_ROOT);
  const fileSystem = require('fs');
  for (const start of [__dirname, process.cwd()]) {
    let current = path.resolve(start);
    for (let depth = 0; depth < 7; depth += 1) {
      if (
        fileSystem.existsSync(path.join(current, 'backend-admin')) &&
        fileSystem.existsSync(path.join(current, 'database'))
      ) return current;
      const parent = path.dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }
  return path.resolve(__dirname, '..', '..', '..');
}

const PROJECT_ROOT = findProjectRoot();
const STORAGE_ROOT = path.resolve(PROJECT_ROOT, process.env.STORAGE_ROOT || 'storage');
const PUBLIC_STORAGE_ROOT = path.resolve(
  PROJECT_ROOT,
  process.env.STORAGE_PUBLIC_DIR || path.join(STORAGE_ROOT, 'public')
);
const PRIVATE_STORAGE_ROOT = path.resolve(
  PROJECT_ROOT,
  process.env.STORAGE_PRIVATE_DIR || path.join(STORAGE_ROOT, 'private')
);
const UPLOADS_ROOT = PUBLIC_STORAGE_ROOT;
const PRIVATE_BUCKETS = new Set(
  (process.env.STORAGE_PRIVATE_BUCKETS || 'kyc')
    .split(',')
    .map((bucket) => bucket.trim())
    .filter(Boolean)
);

function ensureConfiguredPublicSymlink() {
  const configuredLink = process.env.STORAGE_PUBLIC_SYMLINK;
  if (!configuredLink) return;
  const linkPath = path.resolve(PROJECT_ROOT, configuredLink);
  const relative = path.relative(PROJECT_ROOT, linkPath);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('STORAGE_PUBLIC_SYMLINK must point inside PROJECT_ROOT');
  }
  try {
    require('fs').lstatSync(linkPath);
    console.warn(`Storage symlink path already exists; leaving it unchanged: ${linkPath}`);
    return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  require('fs').mkdirSync(path.dirname(linkPath), { recursive: true });
  require('fs').mkdirSync(PUBLIC_STORAGE_ROOT, { recursive: true });
  require('fs').symlinkSync(PUBLIC_STORAGE_ROOT, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
}

ensureConfiguredPublicSymlink();

function getDbProvider() {
  return String(process.env.DB_PROVIDER || 'mysql').trim().toLowerCase();
}

function hasSupabaseStorage() {
  return getDbProvider() === 'supabase' && Boolean(
    supabase && process.env.SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY)
  );
}

function safeSegments(value) {
  const segments = String(value || '').replace(/\\/g, '/').split('/').filter(Boolean);
  if (!segments.length || segments.some((segment) => segment === '.' || segment === '..' || segment.includes('\0'))) {
    throw new Error('Invalid storage path');
  }
  return segments;
}

function safeBucketName(bucket) {
  const name = String(bucket || '');
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw new Error('Invalid storage bucket');
  return name;
}

function resolveUnder(root, bucket, filePath) {
  const safeBucket = safeBucketName(bucket);
  const segments = safeSegments(filePath);
  const target = path.resolve(root, safeBucket, ...segments);
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Invalid storage path');
  return { safeBucket, normalizedRel: segments.join('/'), target };
}

function getVisibility(bucket, requestedVisibility) {
  if (requestedVisibility === 'private' || requestedVisibility === 'public') return requestedVisibility;
  return PRIVATE_BUCKETS.has(String(bucket)) ? 'private' : 'public';
}

function extractStorageKey(bucket, urlOrPath) {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const clean = urlOrPath.split('?')[0];
  const prefixes = [
    `/uploads/${bucket}/`,
    `/storage/private/${bucket}/`,
    `/storage/v1/object/public/${bucket}/`,
    `/storage/v1/object/sign/${bucket}/`,
  ];
  for (const prefix of prefixes) {
    const index = clean.indexOf(prefix);
    if (index >= 0) {
      try { return decodeURIComponent(clean.slice(index + prefix.length)); } catch { return null; }
    }
  }
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) return clean.replace(/^\/+/, '');
  return null;
}

async function uploadFile({ bucket, filePath, buffer, contentType = 'application/octet-stream', upsert = true, visibility }) {
  if (hasSupabaseStorage()) {
    const { error } = await supabase.storage.from(bucket).upload(filePath, buffer, { contentType, upsert });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  const isPrivate = getVisibility(bucket, visibility) === 'private';
  const root = isPrivate ? PRIVATE_STORAGE_ROOT : PUBLIC_STORAGE_ROOT;
  const { safeBucket, normalizedRel, target } = resolveUnder(root, bucket, filePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  const realRoot = await fs.realpath(root);
  const realParent = await fs.realpath(path.dirname(target));
  if (!realParent.startsWith(realRoot + path.sep)) throw new Error('Invalid storage path');
  try {
    if ((await fs.lstat(target)).isSymbolicLink()) throw new Error('Invalid storage path');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await fs.writeFile(target, buffer, { flag: upsert ? 'w' : 'wx' });
  return isPrivate
    ? `/storage/private/${safeBucket}/${normalizedRel}`
    : `/uploads/${safeBucket}/${normalizedRel}`;
}

async function removeFiles({ bucket, paths = [] }) {
  const originalPaths = Array.isArray(paths) ? paths : [paths];
  const cleanPaths = originalPaths.map((value) => ({
    key: extractStorageKey(bucket, value) || value,
    private: typeof value === 'string' && value.includes(`/storage/private/${bucket}/`),
  })).filter(({ key }) => Boolean(key));
  if (!cleanPaths.length) return;

  if (hasSupabaseStorage()) {
    const { error } = await supabase.storage.from(bucket).remove(cleanPaths.map(({ key }) => key));
    if (error) console.warn(`Storage remove warning (${bucket}):`, error.message);
    return;
  }

  for (const { key: rel, private: wasPrivate } of cleanPaths) {
    try {
      const root = wasPrivate ? PRIVATE_STORAGE_ROOT : PUBLIC_STORAGE_ROOT;
      const { target } = resolveUnder(root, bucket, rel);
      const realRoot = await fs.realpath(root);
      const realTarget = await fs.realpath(target);
      if (!realTarget.startsWith(realRoot + path.sep)) continue;
      await fs.unlink(realTarget);
    } catch {
      // Missing files and paths outside the configured storage roots are ignored.
    }
  }
}

function privateStorageHandler(req, res, next) {
  (async () => {
    const parts = String(req.path || '').split('/').filter(Boolean).map(decodeURIComponent);
    if (parts.length < 2) return res.sendStatus(404);
    const [bucket, ...fileParts] = parts;
    if (!PRIVATE_BUCKETS.has(bucket)) return res.sendStatus(404);

    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : req.cookies?.admin_token;
    if (!token || !process.env.JWT_SECRET) return res.sendStatus(401);

    let principal;
    try { principal = jwt.verify(token, process.env.JWT_SECRET); } catch { return res.sendStatus(401); }
    if (!['admin', 'superadmin'].includes(principal?.role)) return res.sendStatus(403);

    const { target } = resolveUnder(PRIVATE_STORAGE_ROOT, bucket, fileParts.join('/'));
    const realRoot = await fs.realpath(PRIVATE_STORAGE_ROOT);
    const realTarget = await fs.realpath(target);
    if (!realTarget.startsWith(realRoot + path.sep)) return res.sendStatus(404);
    const stat = await fs.stat(realTarget);
    if (!stat.isFile()) return res.sendStatus(404);
    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    return res.type(path.extname(realTarget)).sendFile(realTarget);
  })().catch((error) => {
    if (error.code === 'ENOENT') return res.sendStatus(404);
    if (error instanceof URIError || error.message === 'Invalid storage path' || error.message === 'Invalid storage bucket') {
      return res.sendStatus(404);
    }
    return next(error);
  });
}

module.exports = {
  PRIVATE_STORAGE_ROOT,
  PROJECT_ROOT,
  PUBLIC_STORAGE_ROOT,
  UPLOADS_ROOT,
  extractStorageKey,
  hasSupabaseStorage,
  privateStorageHandler,
  removeFiles,
  uploadFile,
};
