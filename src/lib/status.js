const fs = require('fs/promises');
const path = require('path');
const {
  createBlobObjectBuffer,
  hashObjectBuffer,
  readObjectByHash,
} = require('./objects');
const {
  readCurrentCommitHash,
  getCurrentBranchName,
} = require('./refs');
const { readIndex } = require('./index');

function normalize(p) {
  return p.replace(/\\/g, '/');
}

function shouldSkipEntry(entryName) {
  return entryName === '.tmoodgit';
}

async function hashFileWithoutWriting(filePath) {
  const fileBuffer = await fs.readFile(filePath);
  const objectBuffer = createBlobObjectBuffer(fileBuffer);
  return hashObjectBuffer(objectBuffer);
}

async function collectWorkingTreeFiles(dir, root, map) {
  const entries = await fs.readdir(dir, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    if (shouldSkipEntry(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);

    if (entry.isFile()) {
      const relative = normalize(
        path.relative(root, fullPath),
      );
      const hash = await hashFileWithoutWriting(fullPath);
      map.set(relative, hash);
    } else if (entry.isDirectory()) {
      await collectWorkingTreeFiles(fullPath, root, map);
    }
  }
}

async function collectCommitFiles(treeHash, prefix, map) {
  const tree = await readObjectByHash(treeHash);

  for (const entry of tree.content) {
    const filePath = normalize(
      prefix ? path.join(prefix, entry.name) : entry.name,
    );

    if (entry.type === 'blob') {
      map.set(filePath, entry.hash);
    } else if (entry.type === 'tree') {
      await collectCommitFiles(entry.hash, filePath, map);
    }
  }
}

async function getHeadFilesMap() {
  const commitHash = await readCurrentCommitHash();
  const map = new Map();

  if (!commitHash) return map;

  const commit = await readObjectByHash(commitHash);
  await collectCommitFiles(commit.content.tree, '', map);

  return map;
}

async function getWorkingFilesMap() {
  const map = new Map();
  await collectWorkingTreeFiles(
    process.cwd(),
    process.cwd(),
    map,
  );
  return map;
}

async function getStatus() {
  const branch = await getCurrentBranchName();

  const rawIndex = await readIndex();
  const index = {};
  for (const key in rawIndex) {
    index[normalize(key)] = rawIndex[key];
  }

  const headMap = await getHeadFilesMap();
  const workingMap = await getWorkingFilesMap();

  // staged entries: { path, kind: 'new file' | 'modified' }
  const staged = [];
  const modified = [];
  const deleted = [];
  const untracked = [];

  for (const file in index) {
    const headHash = headMap.get(file);

    if (headHash === undefined) {
      staged.push({ path: file, kind: 'new file' });
    } else if (headHash !== index[file]) {
      staged.push({ path: file, kind: 'modified' });
    }
  }

  for (const file in index) {
    const workingHash = workingMap.get(file);

    if (workingHash === undefined) {
      deleted.push(file);
    } else if (workingHash !== index[file]) {
      modified.push(file);
    }
  }

  for (const [file] of workingMap) {
    if (!(file in index)) {
      untracked.push(file);
    }
  }

  return {
    branch,
    staged,
    modified,
    deleted,
    untracked,
    isClean:
      staged.length === 0 &&
      modified.length === 0 &&
      deleted.length === 0,
  };
}

module.exports = { getStatus };
