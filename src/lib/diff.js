const fs = require('fs/promises');
const path = require('path');
const { readIndex } = require('./index');
const { readObjectByHash } = require('./objects');
const { readCurrentCommitHash } = require('./refs');

function normalize(p) {
  return p.replace(/\\/g, '/');
}

function computeLineDiff(oldLines, newLines) {
  // simple LCS-based line diff
  const m = oldLines.length;
  const n = newLines.length;

  const dp = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const hunks = [];
  let i = 0;
  let j = 0;

  while (i < m || j < n) {
    if (i < m && j < n && oldLines[i] === newLines[j]) {
      hunks.push({ type: 'context', line: oldLines[i] });
      i++;
      j++;
    } else if (
      j < n &&
      (i >= m || dp[i][j + 1] >= dp[i + 1][j])
    ) {
      hunks.push({ type: 'add', line: newLines[j] });
      j++;
    } else {
      hunks.push({ type: 'remove', line: oldLines[i] });
      i++;
    }
  }

  return hunks;
}

function renderDiff(filePath, oldText, newText) {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const hunks = computeLineDiff(oldLines, newLines);

  const CONTEXT_LINES = 3;
  const output = [];

  output.push(
    `diff --tmoodgit a/${filePath} b/${filePath}`,
  );
  output.push(`--- a/${filePath}`);
  output.push(`+++ b/${filePath}`);

  // group into changed regions with surrounding context
  const changed = hunks
    .map((h, i) => ({ ...h, i }))
    .filter((h) => h.type !== 'context');

  if (changed.length === 0) return null;

  const regions = [];
  let region = [changed[0]];

  for (let k = 1; k < changed.length; k++) {
    if (
      changed[k].i - changed[k - 1].i <=
      CONTEXT_LINES * 2
    ) {
      region.push(changed[k]);
    } else {
      regions.push(region);
      region = [changed[k]];
    }
  }
  regions.push(region);

  for (const reg of regions) {
    const start = Math.max(0, reg[0].i - CONTEXT_LINES);
    const end = Math.min(
      hunks.length - 1,
      reg[reg.length - 1].i + CONTEXT_LINES,
    );
    const slice = hunks.slice(start, end + 1);

    output.push('@@ -snippet +snippet @@');
    for (const h of slice) {
      if (h.type === 'add') output.push(`+ ${h.line}`);
      else if (h.type === 'remove')
        output.push(`- ${h.line}`);
      else output.push(`  ${h.line}`);
    }
  }

  return output.join('\n');
}

async function diffIndexVsWorking() {
  const rawIndex = await readIndex();
  const index = {};
  for (const key in rawIndex) {
    index[normalize(key)] = rawIndex[key];
  }

  const results = [];

  for (const filePath in index) {
    const absolutePath = path.resolve(
      process.cwd(),
      filePath,
    );

    let workingText;
    try {
      workingText = await fs.readFile(absolutePath, 'utf8');
    } catch {
      results.push(`deleted: ${filePath}`);
      continue;
    }

    const blobObject = await readObjectByHash(
      index[filePath],
    );
    const indexText =
      blobObject.contentBuffer.toString('utf8');

    if (indexText === workingText) continue;

    const rendered = renderDiff(
      filePath,
      indexText,
      workingText,
    );
    if (rendered) results.push(rendered);
  }

  return results.join('\n\n');
}

async function diffHeadVsIndex() {
  const commitHash = await readCurrentCommitHash();

  if (!commitHash) {
    return 'No commits yet.';
  }

  const rawIndex = await readIndex();
  const index = {};
  for (const key in rawIndex) {
    index[normalize(key)] = rawIndex[key];
  }

  const commitObject = await readObjectByHash(commitHash);
  const headFiles = new Map();

  async function collectFiles(treeHash, prefix) {
    const tree = await readObjectByHash(treeHash);
    for (const entry of tree.content) {
      const filePath = normalize(
        prefix ? path.join(prefix, entry.name) : entry.name,
      );
      if (entry.type === 'blob') {
        headFiles.set(filePath, entry.hash);
      } else if (entry.type === 'tree') {
        await collectFiles(entry.hash, filePath);
      }
    }
  }

  await collectFiles(commitObject.content.tree, '');

  const results = [];
  const allFiles = new Set([
    ...headFiles.keys(),
    ...Object.keys(index),
  ]);

  for (const filePath of allFiles) {
    const headHash = headFiles.get(filePath);
    const indexHash = index[filePath];

    if (headHash === indexHash) continue;

    let oldText = '';
    let newText = '';

    if (headHash) {
      const obj = await readObjectByHash(headHash);
      oldText = obj.contentBuffer.toString('utf8');
    }

    if (indexHash) {
      const obj = await readObjectByHash(indexHash);
      newText = obj.contentBuffer.toString('utf8');
    }

    const rendered = renderDiff(filePath, oldText, newText);
    if (rendered) results.push(rendered);
  }

  return results.join('\n\n');
}

module.exports = { diffIndexVsWorking, diffHeadVsIndex };
