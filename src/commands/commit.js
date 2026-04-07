const { ensureRepoInitialized } = require('../lib/repo');
const { readIndex } = require('../lib/index');
const {
  createTreeObjectBuffer,
  createCommitObjectBuffer,
  writeObject,
  readObjectByHash,
} = require('../lib/objects');
const {
  readCurrentCommitHash,
  updateCurrentBranchRef,
} = require('../lib/refs');

function buildDirectoryTree(index) {
  const root = {};

  for (const filePath in index) {
    const parts = filePath.split('/');
    let current = root;

    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]]) current[parts[i]] = {};
      current = current[parts[i]];
    }

    current[parts[parts.length - 1]] = index[filePath];
  }

  return root;
}

async function writeNestedTree(node) {
  const entries = [];

  for (const name of Object.keys(node).sort()) {
    const value = node[name];

    if (typeof value === 'string') {
      entries.push({ name, type: 'blob', hash: value });
    } else {
      const treeHash = await writeNestedTree(value);
      entries.push({ name, type: 'tree', hash: treeHash });
    }
  }

  const buf = createTreeObjectBuffer(entries);
  return writeObject(buf);
}

async function commit(message) {
  if (!message) {
    throw new Error(
      'Missing commit message. Usage: tmoodgit commit -m "your message"',
    );
  }

  await ensureRepoInitialized();

  const index = await readIndex();
  const filePaths = Object.keys(index);

  if (filePaths.length === 0) {
    console.log('nothing to commit');
    return;
  }

  const directoryTree = buildDirectoryTree(index);
  const rootTreeHash = await writeNestedTree(directoryTree);

  const parentCommitHash = await readCurrentCommitHash();

  if (parentCommitHash) {
    const parentCommitObject = await readObjectByHash(
      parentCommitHash,
    );

    if (parentCommitObject.type !== 'commit') {
      throw new Error(
        `Expected commit object for hash ${parentCommitHash}, but found ${parentCommitObject.type}.`,
      );
    }

    if (parentCommitObject.content.tree === rootTreeHash) {
      console.log('nothing to commit');
      return;
    }
  }

  const commitData = {
    tree: rootTreeHash,
    parent: parentCommitHash,
    message,
    timestamp: new Date().toISOString(),
  };

  const commitObjectBuffer =
    createCommitObjectBuffer(commitData);
  const commitHash = await writeObject(commitObjectBuffer);

  await updateCurrentBranchRef(commitHash);

  console.log(commitHash);
}

module.exports = commit;
