#!/usr/bin/env node

const add = require('./commands/add');
const init = require('./commands/init');
const status = require('./commands/status');
const unstage = require('./commands/unstage');
const hashObject = require('./commands/hash-object');
const writeTree = require('./commands/write-tree');
const commit = require('./commands/commit');
const log = require('./commands/log');
const branch = require('./commands/branch');
const checkout = require('./commands/checkout');
const diff = require('./commands/diff');

function getCommitMessageFromArgs(args) {
  const messageFlagIndex = args.indexOf('-m');
  if (messageFlagIndex === -1) return null;
  return args[messageFlagIndex + 1] || null;
}

function printUsage() {
  console.error('Usage: tmoodgit <command> [options]');
  console.error(
    'Commands: init, add, status, unstage, hash-object, write-tree, commit, log, branch, checkout, diff',
  );
}

async function main() {
  const command = process.argv[2];
  const args = process.argv.slice(3);

  try {
    if (command === 'init') {
      await init();
      return;
    }
    if (command === 'add') {
      await add(args[0] || null);
      return;
    }
    if (command === 'status') {
      await status();
      return;
    }
    if (command === 'unstage') {
      await unstage(args[0] || null);
      return;
    }
    if (command === 'hash-object') {
      await hashObject(args[0]);
      return;
    }
    if (command === 'write-tree') {
      await writeTree();
      return;
    }
    if (command === 'commit') {
      await commit(getCommitMessageFromArgs(args));
      return;
    }
    if (command === 'log') {
      await log();
      return;
    }
    if (command === 'branch') {
      await branch(args[0] || null);
      return;
    }
    if (command === 'checkout') {
      await checkout(args[0] || null);
      return;
    }
    if (command === 'diff') {
      await diff(args[0] || null);
      return;
    }

    printUsage();
    process.exit(1);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

main();
