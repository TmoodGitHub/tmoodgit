const fs = require('fs/promises');
const {
  getRepoPath,
  getObjectsPath,
  getRefsPath,
  getHeadsPath,
  getHeadFilePath,
} = require('../lib/paths');
const { pathExists } = require('../lib/repo');

async function init() {
  const repoPath = getRepoPath();
  const objectsPath = getObjectsPath();
  const refsPath = getRefsPath();
  const headsPath = getHeadsPath();
  const headFilePath = getHeadFilePath();

  const repoAlreadyExists = await pathExists(repoPath);

  if (repoAlreadyExists) {
    console.log('Repository already initialized.');
    return;
  }

  await fs.mkdir(repoPath, { recursive: true });
  await fs.mkdir(objectsPath, { recursive: true });
  await fs.mkdir(refsPath, { recursive: true });
  await fs.mkdir(headsPath, { recursive: true });

  await fs.writeFile(
    headFilePath,
    'ref: refs/heads/main\n',
    'utf8',
  );

  console.log(
    `Congratulation! You have initialized an empty tmoodgit repository in ${repoPath}! Hurray!`,
  );
}

module.exports = init;
