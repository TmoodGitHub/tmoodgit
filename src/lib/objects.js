const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { getObjectsPath } = require('./paths');
const { pathExists } = require('./repo');

function createObjectBuffer(type, contentBuffer) {
  const headerBuffer = Buffer.from(
    `${type} ${contentBuffer.length}\0`,
    'utf8',
  );

  return Buffer.concat([headerBuffer, contentBuffer]);
}

function createBlobObjectBuffer(fileBuffer) {
  return createObjectBuffer('blob', fileBuffer);
}

function createTreeObjectBuffer(entries) {
  const treeContentBuffer = Buffer.from(
    JSON.stringify(entries),
    'utf8',
  );

  return createObjectBuffer('tree', treeContentBuffer);
}

function createCommitObjectBuffer(commitData) {
  const commitContentBuffer = Buffer.from(
    JSON.stringify(commitData),
    'utf8',
  );

  return createObjectBuffer('commit', commitContentBuffer);
}

function hashObjectBuffer(objectBuffer) {
  return crypto
    .createHash('sha1')
    .update(objectBuffer)
    .digest('hex');
}

function getObjectDirectoryPath(hash) {
  return path.join(getObjectsPath(), hash.slice(0, 2));
}

function getObjectFilePath(hash) {
  return path.join(
    getObjectDirectoryPath(hash),
    hash.slice(2),
  );
}

async function writeObject(objectBuffer) {
  const hash = hashObjectBuffer(objectBuffer);
  const objectDirectoryPath = getObjectDirectoryPath(hash);
  const objectFilePath = getObjectFilePath(hash);

  await fs.mkdir(objectDirectoryPath, {
    recursive: true,
  });

  const objectAlreadyExists =
    await pathExists(objectFilePath);

  if (!objectAlreadyExists) {
    await fs.writeFile(objectFilePath, objectBuffer);
  }

  return hash;
}

async function hashFileAsBlob(filePath) {
  const fileBuffer = await fs.readFile(filePath);
  const objectBuffer = createBlobObjectBuffer(fileBuffer);
  const hash = await writeObject(objectBuffer);

  return hash;
}

function parseObjectBuffer(objectBuffer) {
  const nullByteIndex = objectBuffer.indexOf(0);

  if (nullByteIndex === -1) {
    throw new Error(
      'Invalid object format. Missing null byte separator.',
    );
  }

  const header = objectBuffer
    .subarray(0, nullByteIndex)
    .toString('utf8');

  const firstSpaceIndex = header.indexOf(' ');

  if (firstSpaceIndex === -1) {
    throw new Error(
      'Invalid object format. Missing object header space separator.',
    );
  }

  const type = header.slice(0, firstSpaceIndex);
  const sizeText = header.slice(firstSpaceIndex + 1);
  const declaredSize = Number(sizeText);

  if (!Number.isInteger(declaredSize) || declaredSize < 0) {
    throw new Error(
      `Invalid object size in header: ${sizeText}`,
    );
  }

  const contentBuffer = objectBuffer.subarray(
    nullByteIndex + 1,
  );

  if (contentBuffer.length !== declaredSize) {
    throw new Error(
      `Object size mismatch. Declared ${declaredSize}, actual ${contentBuffer.length}.`,
    );
  }

  let content;

  if (type === 'blob') {
    content = contentBuffer;
  } else if (type === 'tree' || type === 'commit') {
    content = JSON.parse(contentBuffer.toString('utf8'));
  } else {
    throw new Error(`Unsupported object type: ${type}`);
  }

  return {
    type,
    size: declaredSize,
    contentBuffer,
    content,
  };
}

async function readObjectByHash(hash) {
  const objectFilePath = getObjectFilePath(hash);
  const objectExists = await pathExists(objectFilePath);

  if (!objectExists) {
    throw new Error(`Object not found for hash: ${hash}`);
  }

  const objectBuffer = await fs.readFile(objectFilePath);
  return parseObjectBuffer(objectBuffer);
}

module.exports = {
  createObjectBuffer,
  createBlobObjectBuffer,
  createTreeObjectBuffer,
  createCommitObjectBuffer,
  hashObjectBuffer,
  getObjectDirectoryPath,
  getObjectFilePath,
  writeObject,
  hashFileAsBlob,
  parseObjectBuffer,
  readObjectByHash,
};
