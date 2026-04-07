const fs = require('fs/promises');
const path = require('path');
const { getIndexFilePath } = require('./paths');
const { pathExists } = require('./repo');

async function readIndex() {
  const indexFilePath = getIndexFilePath();

  const exists = await pathExists(indexFilePath);

  if (!exists) {
    return {};
  }

  const content = await fs.readFile(indexFilePath, 'utf8');

  try {
    return JSON.parse(content);
  } catch {
    throw new Error('Index file is corrupted.');
  }
}

async function writeIndex(indexData) {
  const indexFilePath = getIndexFilePath();
  const directoryPath = path.dirname(indexFilePath);

  await fs.mkdir(directoryPath, { recursive: true });

  await fs.writeFile(
    indexFilePath,
    JSON.stringify(indexData, null, 2),
    'utf8',
  );
}

async function upsertIndexEntry(filePath, hash) {
  const index = await readIndex();

  index[filePath] = hash;

  await writeIndex(index);
}

async function removeIndexEntry(filePath) {
  const index = await readIndex();

  delete index[filePath];

  await writeIndex(index);
}

async function clearIndex() {
  await writeIndex({});
}

module.exports = {
  readIndex,
  writeIndex,
  upsertIndexEntry,
  removeIndexEntry,
  clearIndex,
};
