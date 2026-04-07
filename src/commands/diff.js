const { ensureRepoInitialized } = require('../lib/repo');
const {
  diffIndexVsWorking,
  diffHeadVsIndex,
} = require('../lib/diff');

async function diff(flag) {
  await ensureRepoInitialized();

  // tmoodgit diff --staged  → HEAD vs index (what you're about to commit)
  // tmoodgit diff           → index vs working tree (unstaged changes)
  const isStaged =
    flag === '--staged' || flag === '--cached';

  const output = isStaged
    ? await diffHeadVsIndex()
    : await diffIndexVsWorking();

  if (!output) {
    console.log('No differences found.');
    return;
  }

  console.log(output);
}

module.exports = diff;
