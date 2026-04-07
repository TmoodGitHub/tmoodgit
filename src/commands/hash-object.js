const path = require('path');
const { ensureRepoInitialized } = require('../lib/repo');
const { hashFileAsBlob } = require('../lib/objects');

async function hashObject(filePath) {
  if (!filePath) {
    throw new Error(
      'Missing file path. Usage: tmoodgit hash-object <file-path>',
    );
  }

  await ensureRepoInitialized();

  const absoluteFilePath = path.resolve(
    process.cwd(),
    filePath,
  );

  try {
    const hash = await hashFileAsBlob(absoluteFilePath);
    console.log(hash);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(
        `File not found: ${absoluteFilePath}`,
      );
    }

    throw error;
  }
}

module.exports = hashObject;
