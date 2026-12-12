const fs = require('fs');
const path = require('path');
const os = require('os');

const localFile = path.join(os.homedir(), '.network-exams', 'data.json');
const blobPath = 'network-exams/data.json';
const isCloud = Boolean(process.env.VERCEL);

function initialData() {
  return {
    key: process.env.EXAM_ADMIN_KEY || '',
    exams: [],
    attempts: [],
    aiConfig: { enabled: false, provider: 'gemini', model: 'gemini-3.1-flash-lite', apiKey: '', baseUrl: 'https://api.openai.com/v1' }
  };
}

async function load() {
  if (!isCloud) {
    fs.mkdirSync(path.dirname(localFile), { recursive: true });
    const data = fs.existsSync(localFile) ? JSON.parse(fs.readFileSync(localFile, 'utf8')) : initialData();
    if (!data.key) data.key = require('crypto').randomBytes(32).toString('hex');
    return { data, etag: null };
  }
  if (!process.env.EXAM_ADMIN_KEY || !process.env.BLOB_STORE_ID) {
    throw new Error('EXAM_ADMIN_KEY وربط مخزن Blob مطلوبان في إعدادات Vercel');
  }
  const { get, head } = require('@vercel/blob');
  const found = await get(blobPath, { access: 'private', useCache: false });
  if (!found) return { data: initialData(), etag: null };
  const metadata = await head(blobPath);
  if (found.blob.etag !== metadata.etag) {
    console.warn('Blob read and metadata ETags differ', { read: found.blob.etag, head: metadata.etag });
    const error = new Error('Blob read and metadata ETags differ');
    error.name = 'BlobPreconditionFailedError';
    throw error;
  }
  const data = JSON.parse(await new Response(found.stream).text());
  data.key = process.env.EXAM_ADMIN_KEY;
  return { data, etag: metadata.etag };
}

async function save(data, etag) {
  if (!isCloud) {
    fs.mkdirSync(path.dirname(localFile), { recursive: true });
    fs.writeFileSync(localFile + '.tmp', JSON.stringify(data));
    fs.renameSync(localFile + '.tmp', localFile);
    return null;
  }
  const { put } = require('@vercel/blob');
  let result;
  try {
    result = await put(blobPath, JSON.stringify(data), {
      access: 'private',
      contentType: 'application/json',
      ...(etag ? { allowOverwrite: true, ifMatch: etag } : {})
    });
  } catch (error) {
    if (error.name === 'BlobPreconditionFailedError') {
      const metadata = await require('@vercel/blob').head(blobPath);
      console.warn('Blob write ETag conflict', { expected: etag, actual: metadata.etag });
    }
    throw error;
  }
  return result.etag;
}

module.exports = { load, save, isCloud };
