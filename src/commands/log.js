const { ensureRepoInitialized } = require('../lib/repo');
const { readCurrentCommitHash } = require('../lib/refs');
const { readObjectByHash } = require('../lib/objects');

function printCommit(commitHash, commitData) {
  console.log(`commit ${commitHash}`);
  console.log(`Date: ${commitData.timestamp}`);
  console.log('');
  console.log(`    ${commitData.message}`);
  console.log('');
}

async function log() {
  await ensureRepoInitialized();

  let currentCommitHash = await readCurrentCommitHash();

  if (!currentCommitHash) {
    console.log('No commits yet.');
    return;
  }

  while (currentCommitHash) {
    const object = await readObjectByHash(
      currentCommitHash,
    );

    if (object.type !== 'commit') {
      throw new Error(
        `Expected commit object for hash ${currentCommitHash}, but found ${object.type}.`,
      );
    }

    const commitData = object.content;

    printCommit(currentCommitHash, commitData);

    currentCommitHash = commitData.parent || null;
  }
}

module.exports = log;
