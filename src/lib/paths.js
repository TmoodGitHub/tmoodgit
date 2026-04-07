const path = require('path');

function getWorkingDirectory() {
  return process.cwd();
}

function getRepoPath() {
  return path.join(getWorkingDirectory(), '.tmoodgit');
}

function getObjectsPath() {
  return path.join(getRepoPath(), 'objects');
}

function getRefsPath() {
  return path.join(getRepoPath(), 'refs');
}

function getHeadsPath() {
  return path.join(getRefsPath(), 'heads');
}

function getHeadFilePath() {
  return path.join(getRepoPath(), 'HEAD');
}

function getIndexFilePath() {
  return path.join(getRepoPath(), 'index');
}

module.exports = {
  getWorkingDirectory,
  getRepoPath,
  getObjectsPath,
  getRefsPath,
  getHeadsPath,
  getHeadFilePath,
  getIndexFilePath,
};
