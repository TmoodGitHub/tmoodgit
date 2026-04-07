const { ensureRepoInitialized } = require('../lib/repo');
const {
  getCurrentBranchName,
  listBranches,
  createBranch,
} = require('../lib/refs');

async function printBranches() {
  const currentBranchName = await getCurrentBranchName();
  const branchNames = await listBranches();

  if (branchNames.length === 0) {
    console.log('No branches found.');
    return;
  }

  for (const branchName of branchNames) {
    if (branchName === currentBranchName) {
      console.log(`**> ${branchName}`);
      continue;
    }

    console.log(`    ${branchName}`);
  }
}

async function branch(branchName) {
  await ensureRepoInitialized();

  if (!branchName) {
    await printBranches();
    return;
  }

  const createdBranchName = await createBranch(branchName);
  console.log(`Created branch ${createdBranchName}`);
}

module.exports = branch;
