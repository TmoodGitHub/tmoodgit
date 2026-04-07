const fs = require('fs/promises');
const path = require('path');
const {
  hashFileAsBlob,
  createBlobObjectBuffer,
  createTreeObjectBuffer,
  hashObjectBuffer,
  writeObject,
} = require('./objects');

function shouldSkipEntry(entryName) {
  return entryName === '.tmoodgit';
}

function sortDirectoryEntries(entries) {
  return entries.sort((leftEntry, rightEntry) => {
    return leftEntry.name.localeCompare(rightEntry.name);
  });
}

async function hashFileAsBlobWithoutWriting(filePath) {
  const fileBuffer = await fs.readFile(filePath);
  const objectBuffer = createBlobObjectBuffer(fileBuffer);
  return hashObjectBuffer(objectBuffer);
}

async function buildTreeEntries(
  directoryPath,
  options = {},
) {
  const { writeObjects = true } = options;

  const directoryEntries = await fs.readdir(directoryPath, {
    withFileTypes: true,
  });

  const filteredEntries = directoryEntries.filter(
    (entry) => {
      return !shouldSkipEntry(entry.name);
    },
  );

  const sortedEntries =
    sortDirectoryEntries(filteredEntries);
  const treeEntries = [];

  for (const entry of sortedEntries) {
    const entryPath = path.join(directoryPath, entry.name);

    if (entry.isFile()) {
      const blobHash = writeObjects
        ? await hashFileAsBlob(entryPath)
        : await hashFileAsBlobWithoutWriting(entryPath);

      treeEntries.push({
        name: entry.name,
        type: 'blob',
        hash: blobHash,
      });

      continue;
    }

    if (entry.isDirectory()) {
      const treeHash = writeObjects
        ? await hashDirectoryAsTree(entryPath)
        : await computeDirectoryTreeHash(entryPath);

      treeEntries.push({
        name: entry.name,
        type: 'tree',
        hash: treeHash,
      });

      continue;
    }

    throw new Error(
      `Unsupported entry type at path: ${entryPath}`,
    );
  }

  return treeEntries;
}

async function hashDirectoryAsTree(directoryPath) {
  const treeEntries = await buildTreeEntries(
    directoryPath,
    {
      writeObjects: true,
    },
  );

  const treeObjectBuffer =
    createTreeObjectBuffer(treeEntries);
  const treeHash = await writeObject(treeObjectBuffer);

  return treeHash;
}

async function computeDirectoryTreeHash(directoryPath) {
  const treeEntries = await buildTreeEntries(
    directoryPath,
    {
      writeObjects: false,
    },
  );

  const treeObjectBuffer =
    createTreeObjectBuffer(treeEntries);
  return hashObjectBuffer(treeObjectBuffer);
}

module.exports = {
  buildTreeEntries,
  hashDirectoryAsTree,
  computeDirectoryTreeHash,
};
