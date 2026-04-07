# tmoodgit

A minimal Git implementation built from scratch in Node.js. This project replicates the core internals of Git such as object storage, the index, refs, trees, and commits to demonstrate how version control works under the hood.

---

## How It Works

Git's power comes from a small set of data structures. tmoodgit is an attempt to implements all of them:

### Object Store

Every file, directory snapshot, and commit is stored as a **content-addressed object** inside `.tmoodgit/objects/`. An object's filename is the SHA-1 hash of its contents, which means:

- Identical content is never stored twice
- Any object can be verified for integrity by rehashing it
- History is immutable by design

There are three object types:

| Type     | What it represents                                                         |
| -------- | -------------------------------------------------------------------------- |
| `blob`   | The raw contents of a file                                                 |
| `tree`   | A directory snapshot: a list of blob/tree entries with names and hashes    |
| `commit` | A pointer to a root tree, a parent commit hash, a message, and a timestamp |

### The Index

The **index** (`.tmoodgit/index`) is a JSON file that maps file paths to blob hashes. It acts as the staging area which is essentially a snapshot of what the next commit will look like. When you `add` a file, its hash is written into the index. When you `commit`, the index is used to build the tree.

### Refs and HEAD

Branches are stored as plain text files in `.tmoodgit/refs/heads/`. Each file contains the hash of the latest commit on that branch.

`HEAD` is a file that points to the current branch reference:

```
ref: refs/heads/main
```

When you commit, the current branch file is updated to the new commit hash. When you checkout, `HEAD` is rewritten to point to a different branch.

---

## Installation

Clone the repository and link it globally:

```bash
git clone https://github.com/your-username/tmoodgit.git
cd tmoodgit
npm install
npm link
```

You can now use `tmoodgit` from any directory.

---

## Commands

### `tmoodgit init`

Initializes an empty repository in the current directory. Creates the `.tmoodgit` folder structure and sets `HEAD` to point to `main`.

```bash
tmoodgit init
# Congratulation! You have initialized an empty tmoodgit repository in /your/path/.tmoodgit! Hurray!
```

---

### `tmoodgit add <file|.>`

Hashes a file as a blob object and stages it in the index. Pass `.` to recursively stage all files in the working directory.

```bash
tmoodgit add README.md
# staged: README.md

tmoodgit add .
# staged: README.md
# staged: src/index.js
# staged: src/utils.js
```

---

### `tmoodgit status`

Compares three sources of truth: HEAD, the index, and the working tree. Then reports what has changed.

```bash
tmoodgit status
# On branch main
#
# Changes to be committed:
#   new file:  src/utils.js
#
# Changes not staged:
#   README.md
#
# Untracked files:
#   notes.txt
```

---

### `tmoodgit diff`

Shows line-by-line differences between the index and the working tree e.g. changes you have made but not yet staged.

```bash
tmoodgit diff
```

Use `--staged` to compare HEAD against the index e.g. what you are about to commit:

```bash
tmoodgit diff --staged
```

---

### `tmoodgit commit -m "<message>"`

Builds a nested tree object from the index, creates a commit object pointing to it, and advances the current branch ref. Skips the commit if nothing has changed since HEAD.

```bash
tmoodgit commit -m "add utility functions"
# 4f3a9c1e8b2d7f06a53c1e9d4b8f2a7c3e5d1b90
```

---

### `tmoodgit log`

Walks the commit chain from HEAD back to the first commit, printing each commit's hash, timestamp, and message.

```bash
tmoodgit log
# commit 4f3a9c1e8b2d7f06a53c1e9d4b8f2a7c3e5d1b90
# Date: 2026-04-07T10:22:11.000Z
#
#     add utility functions
#
# commit 1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b
# Date: 2026-04-07T09:15:00.000Z
#
#     initial commit
```

---

### `tmoodgit branch [name]`

With no arguments, lists all branches and marks the current one with `*`. With a name, creates a new branch pointing to the current commit.

```bash
tmoodgit branch
# **> main
#     feature

tmoodgit branch feature
# Created branch feature
```

---

### `tmoodgit checkout <branch>`

Switches to another branch. Restores the working directory and index to match the target branch's latest commit. Blocks the switch if there are staged or unstaged changes.

```bash
tmoodgit checkout feature
# Switched to branch feature
```

Use `-b` to create a new branch and switch to it in one step:

```bash
tmoodgit checkout -b feature
# Switched to a new branch feature
```

---

### `tmoodgit unstage <file>`

Removes a file from the index without touching the working tree.

```bash
tmoodgit unstage src/utils.js
# unstaged: src/utils.js
```

---

### `tmoodgit hash-object <file>`

Computes and prints the SHA-1 hash of a file as a blob object. Writes the object to the store.

```bash
tmoodgit hash-object README.md
# 7c4a8d09ca3762af61e59520943dc26494f8941b
```

---

### `tmoodgit write-tree`

Hashes the entire working directory as a nested tree object and prints the root tree hash.

```bash
tmoodgit write-tree
# 9f2b3c1a4e5d6f7a8b9c0d1e2f3a4b5c6d7e8f9a
```

---

## Project Structure

```
tmoodgit/
├── index.js              # CLI entry point — routes commands
├── commands/             # One file per command
│   ├── init.js
│   ├── add.js
│   ├── status.js
│   ├── diff.js
│   ├── commit.js
│   ├── log.js
│   ├── branch.js
│   ├── checkout.js
│   ├── unstage.js
│   ├── hash-object.js
│   └── write-tree.js
└── lib/                  # Core internals
    ├── objects.js        # Blob, tree, commit serialization and hashing
    ├── index.js          # Staging area read/write
    ├── refs.js           # Branch and HEAD management
    ├── status.js         # Working tree vs index vs HEAD diffing
    ├── diff.js           # Line-level diff engine (LCS)
    ├── tree.js           # Recursive directory hashing
    ├── working-tree.js   # Restore commits into the filesystem
    ├── paths.js          # Centralized path helpers
    └── repo.js           # Repository existence checks
```

---

## Limitations

This is a learning project, not a production tool. Current limitations:

- No merge support
- Detached HEAD is not supported
- Only flat branch names (no `feature/my-thing`)
- Binary files are stored but diffs are text-only
- No remote support
