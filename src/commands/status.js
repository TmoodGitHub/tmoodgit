const { ensureRepoInitialized } = require('../lib/repo');
const { getStatus } = require('../lib/status');

function printStagedList(title, files) {
  if (files.length === 0) return;

  console.log(title);
  for (const f of files) {
    console.log(`  ${f.kind}:  ${f.path}`);
  }
  console.log('');
}

function printList(title, files) {
  if (files.length === 0) return;

  console.log(title);
  for (const f of files) {
    console.log(`  ${f}`);
  }
  console.log('');
}

async function status() {
  await ensureRepoInitialized();

  const s = await getStatus();

  console.log(`On branch ${s.branch}`);
  console.log('');

  if (s.isClean && s.untracked.length === 0) {
    console.log('nothing to commit, working tree clean');
    return;
  }

  if (s.isClean) {
    console.log('nothing to commit, working tree clean');
    console.log('');
  }

  printStagedList('Changes to be committed:', s.staged);
  printList('Changes not staged:', s.modified);
  printList('Deleted:', s.deleted);
  printList('Untracked files:', s.untracked);
}

module.exports = status;
