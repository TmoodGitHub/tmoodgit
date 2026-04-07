const { ensureRepoInitialized } = require('../lib/repo');
const {
  getCurrentBranchName,
  readBranchCommitHash,
  switchHeadToBranch,
  readCurrentCommitHash,
  createBranch,
} = require('../lib/refs');
const {
  restoreCommitIntoWorkingDirectory,
} = require('../lib/working-tree');
const { computeDirectoryTreeHash } = require('../lib/tree');
const { readObjectByHash } = require('../lib/objects');
const { readIndex, writeIndex } = require('../lib/index');

async function assertWorkingTreeIsClean() {
  const currentCommitHash = await readCurrentCommitHash();
  const index = await readIndex();

  if (!currentCommitHash) {
    if (Object.keys(index).length > 0) {
      throw new Error(
        'Cannot checkout because you have staged changes. Commit or unstage them first.',
      );
    }
    return;
  }

  const currentCommitObject = await readObjectByHash(
    currentCommitHash,
  );

  if (currentCommitObject.type !== 'commit') {
    throw new Error(
      `Expected commit object for hash ${currentCommitHash}, but found ${currentCommitObject.type}.`,
    );
  }

  const committedTreeHash =
    currentCommitObject.content.tree;

  // check for staged changes (index vs HEAD)
  const headFiles = {};
  async function collectFiles(treeHash, prefix) {
    const tree = await readObjectByHash(treeHash);
    for (const entry of tree.content) {
      const filePath = prefix
        ? `${prefix}/${entry.name}`
        : entry.name;
      if (entry.type === 'blob')
        headFiles[filePath] = entry.hash;
      else if (entry.type === 'tree')
        await collectFiles(entry.hash, filePath);
    }
  }
  await collectFiles(committedTreeHash, '');

  for (const file in index) {
    if (index[file] !== headFiles[file]) {
      throw new Error(
        'Cannot checkout because you have staged changes. Commit or unstage them first.',
      );
    }
  }

  // check working tree
  const workingTreeHash = await computeDirectoryTreeHash(
    process.cwd(),
  );
  if (workingTreeHash !== committedTreeHash) {
    throw new Error(
      'Cannot checkout because the working tree has uncommitted changes. Commit them first.',
    );
  }
}

async function buildIndexFromTree(treeHash, prefix) {
  const treeObject = await readObjectByHash(treeHash);
  const result = {};

  for (const entry of treeObject.content) {
    const filePath = prefix
      ? `${prefix}/${entry.name}`
      : entry.name;

    if (entry.type === 'blob') {
      result[filePath] = entry.hash;
    } else if (entry.type === 'tree') {
      const nested = await buildIndexFromTree(
        entry.hash,
        filePath,
      );
      Object.assign(result, nested);
    }
  }

  return result;
}

async function checkout(args) {
  await ensureRepoInitialized();

  const createAndSwitch = args[0] === '-b';
  const branchName = createAndSwitch ? args[1] : args[0];

  if (!branchName) {
    throw new Error(
      'Missing branch name. Usage: tmoodgit checkout <branch-name> or tmoodgit checkout -b <branch-name>',
    );
  }

  if (createAndSwitch) {
    await assertWorkingTreeIsClean();
    await createBranch(branchName);
    await switchHeadToBranch(branchName);
    console.log(`Switched to a new branch ${branchName}`);
    return;
  }

  const currentBranchName = await getCurrentBranchName();

  if (branchName === currentBranchName) {
    console.log(`Already on ${branchName}`);
    return;
  }

  await assertWorkingTreeIsClean();

  const targetCommitHash =
    await readBranchCommitHash(branchName);

  if (!targetCommitHash) {
    throw new Error(
      `Branch not found or has no commits: ${branchName}`,
    );
  }

  await restoreCommitIntoWorkingDirectory(
    targetCommitHash,
    process.cwd(),
  );

  const checkedOutCommit = await readObjectByHash(
    targetCommitHash,
  );
  const newIndex = await buildIndexFromTree(
    checkedOutCommit.content.tree,
    '',
  );
  await writeIndex(newIndex);

  await switchHeadToBranch(branchName);

  console.log(`Switched to branch ${branchName}`);
}

module.exports = checkout;
