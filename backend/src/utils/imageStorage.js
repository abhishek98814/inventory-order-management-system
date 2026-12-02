const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AppError = require('./AppError');

const UPLOAD_ROOT = path.join(__dirname, '../../uploads');

for (const folder of ['products', 'avatars']) {
  fs.mkdirSync(path.join(UPLOAD_ROOT, folder), { recursive: true });
}

const detectType = (buf) => {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
};

const saveImage = async (folder, file) => {
  const type = detectType(file.buffer);
  if (!type) throw new AppError('Only JPEG, PNG or WebP images are allowed', 400);

  const name = `${crypto.randomUUID()}.${type}`;
  await fs.promises.writeFile(path.join(UPLOAD_ROOT, folder, name), file.buffer);
  return `/uploads/${folder}/${name}`;
};

const deleteImage = async (urlPath) => {
  if (!urlPath || !urlPath.startsWith('/uploads/')) return;

  const full = path.join(UPLOAD_ROOT, urlPath.replace('/uploads/', ''));
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) return; // path traversal guard

  await fs.promises.unlink(full).catch(() => {});
};

module.exports = { UPLOAD_ROOT, saveImage, deleteImage };