import { describe, it, beforeEach, afterEach } from 'node:test'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, lstatSync, statSync, symlinkSync, linkSync, utimesSync, chmodSync, rmSync, readlinkSync, readdirSync } from 'node:fs'
import { syncPublicDirectory } from '../../../../lib/cli/public-sync.js'
import { deleteDirectoryRecursive } from '../../../../lib/cli/build-utils.js'

const FIXED_TIME = new Date('2020-01-02T03:04:05.000Z')

function setFixedTime (filePath, time = FIXED_TIME) {
  utimesSync(filePath, time, time)
}

function canCreateFileSymlink (targetDir) {
  const linkPath = join(targetDir, '.symlink-probe')
  try {
    symlinkSync('probe-target', linkPath)
    fs.unlinkSync(linkPath)
    return true
  } catch {
    return false
  }
}

describe('syncPublicDirectory', () => {
  let root
  let sourceDir
  let destDir

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'coralite-public-sync-'))
    sourceDir = join(root, 'public')
    destDir = join(root, 'dist')
    mkdirSync(sourceDir, { recursive: true })
    mkdirSync(destDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(root, {
      recursive: true,
      force: true
    })
  })

  it('copies nested files, creates empty directories, and tracks output paths', async () => {
    mkdirSync(join(sourceDir, 'images', 'nested'), { recursive: true })
    mkdirSync(join(sourceDir, 'empty'), { recursive: true })
    const sourceFile = join(sourceDir, 'images', 'nested', 'photo.txt')
    writeFileSync(sourceFile, 'image-data')
    setFixedTime(sourceFile)
    chmodSync(sourceFile, 0o640)

    const tracked = []
    const changes = []
    const summary = await syncPublicDirectory(sourceDir, destDir, {
      onFile: filePath => tracked.push(filePath),
      onChange: change => changes.push(change)
    })

    const destFile = join(destDir, 'images', 'nested', 'photo.txt')
    assert.equal(readFileSync(destFile, 'utf8'), 'image-data')
    assert.equal(statSync(destFile).mode & 0o777, 0o640)
    assert.equal(Math.trunc(lstatSync(destFile).mtimeMs), Math.trunc(lstatSync(sourceFile).mtimeMs))
    assert.equal(statSync(join(destDir, 'empty')).isDirectory(), true)
    assert.deepEqual(summary, {
      copied: 1,
      unchanged: 0,
      symlinks: 0,
      hardlinks: 0,
      modeChanges: 0,
      bytesCopied: 10
    })
    assert.deepEqual(tracked, [destFile])
    assert.deepEqual(changes.map(change => change.action), ['copy'])
  })

  it('skips unchanged files without replacing their inode', async () => {
    mkdirSync(join(sourceDir, 'nested'), { recursive: true })
    const sourceFile = join(sourceDir, 'nested', 'keep.txt')
    writeFileSync(sourceFile, 'same-content')
    setFixedTime(sourceFile)
    const naturalFile = join(sourceDir, 'nested', 'natural-clock.txt')
    writeFileSync(naturalFile, 'sub-millisecond timestamp')

    await syncPublicDirectory(sourceDir, destDir)
    const destFile = join(destDir, 'nested', 'keep.txt')
    const firstStat = lstatSync(destFile)

    const changes = []
    const summary = await syncPublicDirectory(sourceDir, destDir, {
      onChange: change => changes.push(change)
    })

    const secondStat = lstatSync(destFile)
    assert.equal(secondStat.ino, firstStat.ino)
    assert.equal(secondStat.ctimeMs, firstStat.ctimeMs)
    assert.equal(summary.copied, 0)
    assert.equal(summary.unchanged, 2)
    assert.equal(summary.bytesCopied, 0)
    assert.deepEqual(changes, [])
  })

  it('replaces changed files atomically and preserves source metadata', async () => {
    const sourceFile = join(sourceDir, 'asset.css')
    writeFileSync(sourceFile, 'body { color: red }')
    setFixedTime(sourceFile)
    await syncPublicDirectory(sourceDir, destDir)

    const destFile = join(destDir, 'asset.css')
    const firstStat = lstatSync(destFile)
    writeFileSync(sourceFile, 'body { color: blue }')
    const newTime = new Date('2021-05-06T07:08:09.000Z')
    setFixedTime(sourceFile, newTime)
    chmodSync(sourceFile, 0o600)

    const changes = []
    const summary = await syncPublicDirectory(sourceDir, destDir, {
      onChange: change => changes.push(change)
    })

    const secondStat = lstatSync(destFile)
    assert.notEqual(secondStat.ino, firstStat.ino)
    assert.equal(readFileSync(destFile, 'utf8'), 'body { color: blue }')
    assert.equal(statSync(destFile).mode & 0o777, 0o600)
    assert.equal(Math.trunc(secondStat.mtimeMs), Math.trunc(newTime.getTime()))
    assert.equal(summary.copied, 1)
    assert.equal(summary.unchanged, 0)
    assert.equal(summary.bytesCopied, 20)
    assert.deepEqual(changes.map(change => change.action), ['copy'])
  })

  it('repairs mode-only changes without changing content', async () => {
    const sourceFile = join(sourceDir, 'script.sh')
    writeFileSync(sourceFile, '#!/bin/sh\necho hi\n')
    setFixedTime(sourceFile)
    chmodSync(sourceFile, 0o755)
    await syncPublicDirectory(sourceDir, destDir)

    const destFile = join(destDir, 'script.sh')
    const firstStat = lstatSync(destFile)
    chmodSync(destFile, 0o600)

    const summary = await syncPublicDirectory(sourceDir, destDir)

    const secondStat = lstatSync(destFile)
    assert.equal(statSync(destFile).mode & 0o777, 0o755)
    assert.equal(readFileSync(destFile, 'utf8'), '#!/bin/sh\necho hi\n')
    assert.equal(summary.modeChanges, 1)
    assert.equal(summary.copied, 1)
    assert.notEqual(secondStat.ino, firstStat.ino)
  })

  it('restores deleted and externally modified outputs', async () => {
    const sourceFile = join(sourceDir, 'robots.txt')
    writeFileSync(sourceFile, 'User-agent: *')
    setFixedTime(sourceFile)
    await syncPublicDirectory(sourceDir, destDir)

    const destFile = join(destDir, 'robots.txt')
    writeFileSync(destFile, 'tampered')
    let summary = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(summary.copied, 1)
    assert.equal(readFileSync(destFile, 'utf8'), 'User-agent: *')

    rmSync(destFile)
    summary = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(summary.copied, 1)
    assert.equal(readFileSync(destFile, 'utf8'), 'User-agent: *')
  })

  it('replaces destination type conflicts including directories', async () => {
    writeFileSync(join(sourceDir, 'item'), 'now-a-file')
    mkdirSync(join(destDir, 'item', 'stale'), { recursive: true })
    writeFileSync(join(destDir, 'item', 'stale', 'old.txt'), 'old')

    let summary = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(summary.copied, 1)
    assert.equal(statSync(join(destDir, 'item')).isFile(), true)
    assert.equal(readFileSync(join(destDir, 'item'), 'utf8'), 'now-a-file')

    rmSync(join(sourceDir, 'item'))
    mkdirSync(join(sourceDir, 'item'), { recursive: true })
    writeFileSync(join(sourceDir, 'item', 'child.txt'), 'child')
    summary = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(statSync(join(destDir, 'item')).isDirectory(), true)
    assert.equal(readFileSync(join(destDir, 'item', 'child.txt'), 'utf8'), 'child')
    assert.equal(summary.copied, 1)
  })

  it('preserves symlinks, including relative and broken links', async t => {
    if (!canCreateFileSymlink(root)) {
      t.skip('symlink creation is not available on this platform')
      return
    }
    const targetFile = join(sourceDir, 'target.txt')
    writeFileSync(targetFile, 'target')
    symlinkSync('target.txt', join(sourceDir, 'relative-link'))
    symlinkSync('missing-target.txt', join(sourceDir, 'broken-link'))

    const tracked = []
    const summary = await syncPublicDirectory(sourceDir, destDir, {
      onFile: filePath => tracked.push(filePath)
    })

    assert.equal(lstatSync(join(destDir, 'relative-link')).isSymbolicLink(), true)
    assert.equal(readlinkSync(join(destDir, 'relative-link')), 'target.txt')
    assert.equal(lstatSync(join(destDir, 'broken-link')).isSymbolicLink(), true)
    assert.equal(readlinkSync(join(destDir, 'broken-link')), 'missing-target.txt')
    assert.equal(summary.symlinks, 2)
    assert.equal(tracked.includes(join(destDir, 'relative-link')), true)
    assert.equal(tracked.includes(join(destDir, 'broken-link')), true)

    const second = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(second.copied, 0)
    assert.equal(second.unchanged, 3)

    rmSync(join(sourceDir, 'relative-link'))
    symlinkSync('other-target.txt', join(sourceDir, 'relative-link'))
    const third = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(readlinkSync(join(destDir, 'relative-link')), 'other-target.txt')
    assert.equal(third.symlinks, 1)
  })

  it('preserves source hardlink groups between output files only', async () => {
    const sourceA = join(sourceDir, 'a.bin')
    const sourceB = join(sourceDir, 'b.bin')
    writeFileSync(sourceA, 'shared-content')
    setFixedTime(sourceA)
    linkSync(sourceA, sourceB)

    const summary = await syncPublicDirectory(sourceDir, destDir)
    const destA = join(destDir, 'a.bin')
    const destB = join(destDir, 'b.bin')
    const sourceStat = lstatSync(sourceA)
    const destAStat = lstatSync(destA)
    const destBStat = lstatSync(destB)

    assert.equal(summary.copied, 2)
    assert.equal(summary.hardlinks, 1)
    assert.equal(destAStat.ino, destBStat.ino)
    assert.notEqual(destAStat.ino, sourceStat.ino)
    assert.equal(destAStat.nlink, 2)
    assert.equal(readFileSync(destA, 'utf8'), 'shared-content')
    assert.equal(readFileSync(destB, 'utf8'), 'shared-content')

    const steady = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(steady.copied, 0)
    assert.equal(steady.unchanged, 2)

    writeFileSync(sourceA, 'updated-shared-content')
    setFixedTime(sourceA, new Date('2022-02-02T02:02:02.000Z'))
    const updated = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(updated.copied, 2)
    assert.equal(updated.hardlinks, 1)
    assert.equal(readFileSync(destA, 'utf8'), 'updated-shared-content')
    assert.equal(readFileSync(destB, 'utf8'), 'updated-shared-content')
    assert.equal(lstatSync(destA).ino, lstatSync(destB).ino)

    rmSync(sourceB)
    writeFileSync(sourceB, 'separate-content')
    setFixedTime(sourceB, new Date('2023-03-03T03:03:03.000Z'))
    await syncPublicDirectory(sourceDir, destDir)
    assert.equal(readFileSync(destA, 'utf8'), 'updated-shared-content')
    assert.equal(readFileSync(destB, 'utf8'), 'separate-content')
    assert.notEqual(lstatSync(destA).ino, lstatSync(destB).ino)
  })

  it('reconciles existing duplicate outputs into hardlink groups', async () => {
    const sourceA = join(sourceDir, 'a.bin')
    const sourceB = join(sourceDir, 'b.bin')
    writeFileSync(sourceA, 'group-data')
    setFixedTime(sourceA)
    linkSync(sourceA, sourceB)

    const originalLink = fs.promises.link
    fs.promises.link = async () => {
      const error = new Error('hardlink unsupported')
      error.code = 'EOPNOTSUPP'
      throw error
    }
    let fallbackSummary
    try {
      fallbackSummary = await syncPublicDirectory(sourceDir, destDir)
    } finally {
      fs.promises.link = originalLink
    }

    const destA = join(destDir, 'a.bin')
    const destB = join(destDir, 'b.bin')
    assert.equal(fallbackSummary.hardlinks, 0)
    assert.equal(fallbackSummary.copied, 2)
    assert.notEqual(lstatSync(destA).ino, lstatSync(destB).ino)
    assert.equal(readFileSync(destA, 'utf8'), 'group-data')
    assert.equal(readFileSync(destB, 'utf8'), 'group-data')

    const reconcile = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(reconcile.unchanged, 1)
    assert.equal(reconcile.copied, 1)
    assert.equal(reconcile.hardlinks, 1)
    assert.equal(lstatSync(destA).ino, lstatSync(destB).ino)
    assert.equal(readFileSync(destB, 'utf8'), 'group-data')
  })

  it('does not traverse source directory symlinks', async t => {
    if (!canCreateFileSymlink(root)) {
      t.skip('symlink creation is not available on this platform')
      return
    }
    const externalDir = join(root, 'external')
    mkdirSync(externalDir, { recursive: true })
    writeFileSync(join(externalDir, 'outside.txt'), 'outside')
    symlinkSync(externalDir, join(sourceDir, 'linked-dir'))

    const summary = await syncPublicDirectory(sourceDir, destDir)
    assert.equal(lstatSync(join(destDir, 'linked-dir')).isSymbolicLink(), true)
    assert.deepEqual(readdirSync(destDir), ['linked-dir'])
    assert.equal(summary.copied, 1)
    assert.equal(summary.symlinks, 1)
  })
})

describe('deleteDirectoryRecursive', () => {
  it('unlinks directory symlinks without deleting their targets', () => {
    const root = mkdtempSync(join(tmpdir(), 'coralite-delete-safe-'))
    const outputDir = join(root, 'dist')
    const externalDir = join(root, 'external')
    mkdirSync(outputDir, { recursive: true })
    mkdirSync(externalDir, { recursive: true })
    writeFileSync(join(externalDir, 'keep.txt'), 'safe')

    if (!canCreateFileSymlink(root)) {
      rmSync(root, {
        recursive: true,
        force: true
      })
      return
    }
    symlinkSync(externalDir, join(outputDir, 'linked'))

    deleteDirectoryRecursive(outputDir)

    assert.equal(fs.existsSync(outputDir), false)
    assert.equal(readFileSync(join(externalDir, 'keep.txt'), 'utf8'), 'safe')
    rmSync(root, {
      recursive: true,
      force: true
    })
  })
})
