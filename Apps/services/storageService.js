const fs = require('fs/promises');
const path = require('path');
const supabase = require('../config/supabase');

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');

function hasSupabaseStorage() {
  return Boolean(supabase && process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY));
}

function resolveSafeLocalPath(bucket, filePath) {
  const safeBucket = String(bucket || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const normalizedRel = String(filePath || '').replace(/^\/+/, '');
  const target = path.resolve(UPLOADS_ROOT, safeBucket, normalizedRel);
  if (!target.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return { safeBucket, normalizedRel, target };
}

function extractStorageKey(bucket, urlOrPath) {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const clean = urlOrPath.split('?')[0];
  const localPrefix = `/uploads/${bucket}/`;
  if (clean.includes(localPrefix)) {
    return decodeURIComponent(clean.slice(clean.indexOf(localPrefix) + localPrefix.length));
  }
  const supaPrefix = `/storage/v1/object/public/${bucket}/`;
  if (clean.includes(supaPrefix)) {
    return decodeURIComponent(clean.slice(clean.indexOf(supaPrefix) + supaPrefix.length));
  }
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    return clean.replace(/^\/+/, '');
  }
  return null;
}

async function uploadFile({ bucket, filePath, buffer, contentType = 'application/octet-stream', upsert = true }) {
  if (hasSupabaseStorage()) {
    const { error } = await supabase.storage.from(bucket).upload(filePath, buffer, {
      contentType,
      upsert,
    });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  const { safeBucket, normalizedRel, target } = resolveSafeLocalPath(bucket, filePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
  return `/uploads/${safeBucket}/${normalizedRel.replace(/\\/g, '/')}`;
}

async function removeFiles({ bucket, paths = [] }) {
  const cleanPaths = (Array.isArray(paths) ? paths : [paths])
    .map((p) => extractStorageKey(bucket, p) || p)
    .filter(Boolean);
  if (!cleanPaths.length) return;

  if (hasSupabaseStorage()) {
    const { error } = await supabase.storage.from(bucket).remove(cleanPaths);
    if (error) {
      console.warn(`Storage remove warning (${bucket}):`, error.message);
    }
    return;
  }

  for (const rel of cleanPaths) {
    try {
      const { target } = resolveSafeLocalPath(bucket, rel);
      await fs.unlink(target);
    } catch {
      // Ignore missing local files
    }
  }
}

module.exports = {
  UPLOADS_ROOT,
  extractStorageKey,
  hasSupabaseStorage,
  removeFiles,
  uploadFile,
};
