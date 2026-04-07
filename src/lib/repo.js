const fs = require('fs/promises');
const { getRepoPath } = require('./paths');

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function ensureRepoInitialized() {
  const repoPath = getRepoPath();
  const repoExists = await pathExists(repoPath);

  if (!repoExists) {
    throw new Error(
      'Not a tmoodgit repository. Run `tmoodgit init` first.',
    );
  }
}

module.exports = {
  pathExists,
  ensureRepoInitialized,
};
