const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const SUBDIRS = ['products', 'categories', 'banners', 'brand', 'blog', 'themes', 'gifts', 'misc'];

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

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const folder = safeFolder(req.query.folder || req.body.folder || 'products');
    cb(null, path.join(UPLOAD_ROOT, folder));
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const base = path.basename(file.originalname || 'file', ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'asset';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${base}-${unique}${ext}`);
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
    fileSize: 50 * 1024 * 1024 // 50MB max (supports product videos)
  }
});

function toPublicUrl(file, folder) {
  const safe = safeFolder(folder);
  return `/uploads/${safe}/${file.filename}`;
}

module.exports = {
  UPLOAD_ROOT,
  upload,
  safeFolder,
  toPublicUrl
};
