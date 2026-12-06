import { list, get } from '@vercel/blob';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const folder = process.argv[2];
const output = './blob-download';

if (!folder) {
  console.error('Specify a folder to download.');
  process.exit(1);
}

if (!process.env.BLOB_READ_WRITE_TOKEN) {
  throw new Error('Missing BLOB_READ_WRITE_TOKEN');
}

const prefix = folder.replace(/\/+$/, '') + '/';
let cursor;
let count = 0;

do {
  const result = await list({ prefix, cursor });

  for (const blob of result.blobs) {
    // Dashboard-created folder markers are listed as blobs but cannot be fetched.
    if (blob.pathname.endsWith("/")) continue;

    const access = blob.url.includes('.private.') ? 'private' : 'public';

    console.log(`Downloading: ${blob.pathname}`);

    const response = await fetch(blob.url, {
      headers:
        access === 'private'
          ? {
              Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}`,
            }
          : {},
    });

    if (!response.ok) {
      throw new Error(`${response.status}: ${await response.text()}`);
    }

    const filePath = path.resolve(output, blob.pathname);

    if (!filePath.startsWith(path.resolve(output) + path.sep)) {
      throw new Error('Invalid file path');
    }

    await mkdir(path.dirname(filePath), { recursive: true });

    await writeFile(filePath, Buffer.from(await response.arrayBuffer()));

    console.log(`Downloaded: ${blob.pathname}`);
    count++;
  }

  cursor = result.hasMore ? result.cursor : undefined;
} while (cursor);

console.log(`\nDownloaded ${count} files.`);
