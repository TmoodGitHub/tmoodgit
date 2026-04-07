const { ensureRepoInitialized } = require('../lib/repo');
const { hashDirectoryAsTree } = require('../lib/tree');

async function writeTree() {
  await ensureRepoInitialized();

  const rootTreeHash = await hashDirectoryAsTree(
    process.cwd(),
  );

  console.log(rootTreeHash);
}

module.exports = writeTree;
