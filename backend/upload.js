const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const SUBDIRS = ['products', 'categories', 'banners', 'brand', 'blog', 'themes', 'gifts', 'misc'];

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const SUPABASE_STORAGE_BUCKET = (process.env.SUPABASE_STORAGE_BUCKET || 'lanhskin-media').trim();

const useSupabaseStorage = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const supabase = useSupabaseStorage
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    })
  : null;

for (const dir of SUBDIRS) {
  const full = path.join(UPLOAD_ROOT, dir);
  if (!fs.existsSync(full)) {
    fs.mkdirSync(full, { recursive: true });
  }
}

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov']);

function safeFolder(folder) {
  const clean = String(folder || 'misc').toLowerCase().replace(/[^a-z]/g, '');
  return SUBDIRS.includes(clean) ? clean : 'misc';
}

function buildSafeFilename(originalname = '') {
  const ext = path.extname(originalname || '').toLowerCase() || '.png';
  const base = path.basename(originalname || 'file', ext)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'asset';
  const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  return `${base}-${unique}${ext}`;
}

const storage = useSupabaseStorage
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination(req, file, cb) {
        const folder = safeFolder(req.query.folder || req.body?.folder || 'products');
        cb(null, path.join(UPLOAD_ROOT, folder));
      },
      filename(req, file, cb) {
        cb(null, buildSafeFilename(file.originalname));
      }
    });

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = String(file.mimetype || '').toLowerCase();
  const isImage = IMAGE_EXTS.has(ext) && (mime.startsWith('image/') || mime === 'application/octet-stream');
  const isVideo = VIDEO_EXTS.has(ext) && (mime.startsWith('video/') || mime === 'application/octet-stream');
  if (isImage || isVideo) {
    return cb(null, true);
  }
  cb(new Error('Định dạng file không được hỗ trợ. Chỉ chấp nhận ảnh (jpg, png, webp, gif, svg) hoặc video (mp4, webm, mov).'));
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max
  }
});

let bucketChecked = false;
async function ensureBucketExists() {
  if (!supabase || bucketChecked) return;
  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (!error && Array.isArray(buckets)) {
    const exists = buckets.some(b => b.name === SUPABASE_STORAGE_BUCKET);
    if (!exists) {
      await supabase.storage.createBucket(SUPABASE_STORAGE_BUCKET, { public: true }).catch(() => {});
    }
  }
  bucketChecked = true;
}

async function persistUpload(file, folder) {
  const safe = safeFolder(folder);
  if (useSupabaseStorage && supabase) {
    await ensureBucketExists();
    const filename = buildSafeFilename(file.originalname);
    const objectPath = `${safe}/${filename}`;
    const { error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype || 'application/octet-stream',
        cacheControl: '31536000',
        upsert: false
      });
    if (error) {
      throw new Error(`Lỗi tải file lên Supabase Storage (${SUPABASE_STORAGE_BUCKET}): ${error.message}`);
    }
    const { data } = supabase.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(objectPath);
    return {
      filename,
      url: data.publicUrl,
      mimetype: file.mimetype,
      size: file.size
    };
  }

  return {
    filename: file.filename,
    url: `/uploads/${safe}/${file.filename}`,
    mimetype: file.mimetype,
    size: file.size
  };
}

function toPublicUrl(file, folder) {
  const safe = safeFolder(folder);
  return `/uploads/${safe}/${file.filename}`;
}

module.exports = {
  UPLOAD_ROOT,
  upload,
  safeFolder,
  toPublicUrl,
  persistUpload,
  useSupabaseStorage,
  storageMode: useSupabaseStorage ? 'supabase-storage' : 'local',
  bucketName: SUPABASE_STORAGE_BUCKET
};
