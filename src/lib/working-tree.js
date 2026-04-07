const fs = require('fs/promises');
const path = require('path');
const { readObjectByHash } = require('./objects');

function shouldSkipWorkingDirectoryEntry(entryName) {
  return entryName === '.tmoodgit';
}

async function clearWorkingDirectory(directoryPath) {
  const entries = await fs.readdir(directoryPath, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    if (shouldSkipWorkingDirectoryEntry(entry.name)) {
      continue;
    }

    const entryPath = path.join(directoryPath, entry.name);

    await fs.rm(entryPath, {
      recursive: true,
      force: true,
    });
  }
}

async function restoreTreeIntoDirectory(
  treeHash,
  directoryPath,
) {
  const treeObject = await readObjectByHash(treeHash);

  if (treeObject.type !== 'tree') {
    throw new Error(
      `Expected tree object for hash ${treeHash}, but found ${treeObject.type}.`,
    );
  }

  const treeEntries = treeObject.content;

  for (const entry of treeEntries) {
    const entryPath = path.join(directoryPath, entry.name);

    if (entry.type === 'blob') {
      const blobObject = await readObjectByHash(entry.hash);

      if (blobObject.type !== 'blob') {
        throw new Error(
          `Expected blob object for hash ${entry.hash}, but found ${blobObject.type}.`,
        );
      }

      await fs.writeFile(
        entryPath,
        blobObject.contentBuffer,
      );
      continue;
    }

    if (entry.type === 'tree') {
      await fs.mkdir(entryPath, {
        recursive: true,
      });

      await restoreTreeIntoDirectory(entry.hash, entryPath);
      continue;
    }

    throw new Error(
      `Unsupported tree entry type: ${entry.type}`,
    );
  }
}

async function restoreCommitIntoWorkingDirectory(
  commitHash,
  directoryPath,
) {
  const commitObject = await readObjectByHash(commitHash);

  if (commitObject.type !== 'commit') {
    throw new Error(
      `Expected commit object for hash ${commitHash}, but found ${commitObject.type}.`,
    );
  }

  const rootTreeHash = commitObject.content.tree;

  await clearWorkingDirectory(directoryPath);
  await restoreTreeIntoDirectory(
    rootTreeHash,
    directoryPath,
  );
}

module.exports = {
  clearWorkingDirectory,
  restoreTreeIntoDirectory,
  restoreCommitIntoWorkingDirectory,
};
