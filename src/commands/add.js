const path = require('path');
const fs = require('fs/promises');
const { ensureRepoInitialized } = require('../lib/repo');
const { hashFileAsBlob } = require('../lib/objects');
const { upsertIndexEntry } = require('../lib/index');

function normalize(p) {
  return p.replace(/\\/g, '/');
}

async function addFile(absoluteFilePath) {
  const hash = await hashFileAsBlob(absoluteFilePath);
  const relativePath = normalize(
    path.relative(process.cwd(), absoluteFilePath),
  );
  await upsertIndexEntry(relativePath, hash);
  console.log(`staged: ${relativePath}`);
}

async function addDirectory(absoluteDirPath) {
  const entries = await fs.readdir(absoluteDirPath, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    if (entry.name === '.tmoodgit') continue;

    const entryPath = path.join(
      absoluteDirPath,
      entry.name,
    );

    if (entry.isFile()) {
      await addFile(entryPath);
    } else if (entry.isDirectory()) {
      await addDirectory(entryPath);
    }
  }
}

async function add(filePath) {
  if (!filePath) {
    throw new Error(
      'Missing file path. Usage: tmoodgit add <file-path|.>',
    );
  }

  await ensureRepoInitialized();

  const absolutePath = path.resolve(
    process.cwd(),
    filePath,
  );

  let stats;
  try {
    stats = await fs.stat(absolutePath);
  } catch {
    throw new Error(`Path not found: ${filePath}`);
  }

  if (stats.isDirectory()) {
    await addDirectory(absolutePath);
  } else if (stats.isFile()) {
    await addFile(absolutePath);
  } else {
    throw new Error(`Unsupported path type: ${filePath}`);
  }
}

module.exports = add;
