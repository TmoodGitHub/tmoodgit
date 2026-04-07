const path = require('path');
const { ensureRepoInitialized } = require('../lib/repo');
const {
  readIndex,
  removeIndexEntry,
} = require('../lib/index');

function normalize(p) {
  return p.replace(/\\/g, '/');
}

async function unstage(filePath) {
  if (!filePath) {
    throw new Error(
      'Missing file path. Usage: tmoodgit unstage <file>',
    );
  }

  await ensureRepoInitialized();

  const index = await readIndex();
  const relativePath = normalize(
    path.relative(
      process.cwd(),
      path.resolve(process.cwd(), filePath),
    ),
  );

  if (!index[relativePath]) {
    console.log(`not staged: ${relativePath}`);
    return;
  }

  await removeIndexEntry(relativePath);

  console.log(`unstaged: ${relativePath}`);
}

module.exports = unstage;
