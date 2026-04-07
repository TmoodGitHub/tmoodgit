const fs = require('fs/promises');
const path = require('path');
const {
  getHeadFilePath,
  getRepoPath,
  getHeadsPath,
} = require('./paths');
const { pathExists } = require('./repo');

async function readHeadReference() {
  const headFilePath = getHeadFilePath();
  const headContent = await fs.readFile(
    headFilePath,
    'utf8',
  );
  const trimmedHeadContent = headContent.trim();

  if (!trimmedHeadContent.startsWith('ref: ')) {
    throw new Error(
      'HEAD is not pointing to a branch reference. Detached HEAD is not supported right now.',
    );
  }

  return trimmedHeadContent.slice(5);
}

async function getCurrentBranchFilePath() {
  const headReference = await readHeadReference();
  return path.join(getRepoPath(), headReference);
}

async function getCurrentBranchName() {
  const headReference = await readHeadReference();
  const branchPrefix = 'refs/heads/';

  if (!headReference.startsWith(branchPrefix)) {
    throw new Error(
      `Unsupported HEAD reference: ${headReference}`,
    );
  }

  return headReference.slice(branchPrefix.length);
}

function getBranchFilePath(branchName) {
  return path.join(getHeadsPath(), branchName);
}

async function readBranchCommitHash(branchName) {
  const branchFilePath = getBranchFilePath(branchName);
  const branchFileExists = await pathExists(branchFilePath);

  if (!branchFileExists) {
    return null;
  }

  const branchContent = await fs.readFile(
    branchFilePath,
    'utf8',
  );

  const trimmedBranchContent = branchContent.trim();

  return trimmedBranchContent || null;
}

async function readCurrentCommitHash() {
  const currentBranchName = await getCurrentBranchName();
  return readBranchCommitHash(currentBranchName);
}

async function updateCurrentBranchRef(commitHash) {
  const currentBranchFilePath =
    await getCurrentBranchFilePath();
  const currentBranchDirectoryPath = path.dirname(
    currentBranchFilePath,
  );

  await fs.mkdir(currentBranchDirectoryPath, {
    recursive: true,
  });

  await fs.writeFile(
    currentBranchFilePath,
    `${commitHash}\n`,
    'utf8',
  );
}

async function listBranches() {
  const headsPath = getHeadsPath();
  const headsPathExists = await pathExists(headsPath);

  if (!headsPathExists) {
    return [];
  }

  const entries = await fs.readdir(headsPath, {
    withFileTypes: true,
  });

  const branchNames = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((leftBranchName, rightBranchName) => {
      return leftBranchName.localeCompare(rightBranchName);
    });

  return branchNames;
}

function validateBranchName(branchName) {
  if (!branchName) {
    throw new Error('Branch name is required.');
  }

  const trimmedBranchName = branchName.trim();

  if (!trimmedBranchName) {
    throw new Error('Branch name cannot be empty.');
  }

  if (trimmedBranchName.includes(' ')) {
    throw new Error(
      'Branch names cannot contain spaces right now.',
    );
  }

  if (trimmedBranchName.includes('..')) {
    throw new Error(
      'Branch names cannot contain consecutive dots.',
    );
  }

  if (trimmedBranchName.includes('/')) {
    throw new Error(
      'Nested branch names are not supported right now.',
    );
  }

  if (
    trimmedBranchName === '.' ||
    trimmedBranchName === '..'
  ) {
    throw new Error('Invalid branch name.');
  }

  return trimmedBranchName;
}

async function createBranch(branchName) {
  const validatedBranchName =
    validateBranchName(branchName);
  const currentCommitHash = await readCurrentCommitHash();

  if (!currentCommitHash) {
    throw new Error(
      'Cannot create a branch before the first commit.',
    );
  }

  const newBranchFilePath = getBranchFilePath(
    validatedBranchName,
  );

  const branchAlreadyExists = await pathExists(
    newBranchFilePath,
  );

  if (branchAlreadyExists) {
    throw new Error(
      `Branch already exists: ${validatedBranchName}`,
    );
  }

  await fs.mkdir(getHeadsPath(), {
    recursive: true,
  });

  await fs.writeFile(
    newBranchFilePath,
    `${currentCommitHash}\n`,
    'utf8',
  );

  return validatedBranchName;
}

async function switchHeadToBranch(branchName) {
  const validatedBranchName =
    validateBranchName(branchName);
  const branchFilePath = getBranchFilePath(
    validatedBranchName,
  );
  const branchExists = await pathExists(branchFilePath);

  if (!branchExists) {
    throw new Error(
      `Branch not found: ${validatedBranchName}`,
    );
  }

  const headFilePath = getHeadFilePath();

  await fs.writeFile(
    headFilePath,
    `ref: refs/heads/${validatedBranchName}\n`,
    'utf8',
  );

  return validatedBranchName;
}

module.exports = {
  readHeadReference,
  getCurrentBranchFilePath,
  getCurrentBranchName,
  getBranchFilePath,
  readBranchCommitHash,
  readCurrentCommitHash,
  updateCurrentBranchRef,
  listBranches,
  createBranch,
  switchHeadToBranch,
};
