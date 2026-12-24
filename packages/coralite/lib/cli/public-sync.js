import fs, { constants } from 'node:fs'
import path from 'node:path'
import { copyFile, rename, symlink, utimes } from 'node:fs/promises'

let tempSequence = 0

/**
 * Returns the bigint lstat for a path, or null when it does not exist.
 *
 * @param {string} filePath - Path to inspect.
 * @returns {import('node:fs').BigIntStats|null} File stats or null.
 */
function lstatOrNull (filePath) {
  return fs.lstatSync(filePath, {
    bigint: true,
    throwIfNoEntry: false
  }) || null
}

/**
 * Extracts permission bits from a stat object.
 *
 * @param {import('node:fs').BigIntStats} stat - File stats.
 * @returns {number} Permission bits.
 */
function permissionBits (stat) {
  return Number(stat.mode & 0o7777n)
}

/**
 * Compares file modification times with a one-millisecond rounding tolerance.
 *
 * @param {bigint} sourceNanoseconds - Source modification time in nanoseconds.
 * @param {bigint} destNanoseconds - Destination modification time in nanoseconds.
 * @returns {boolean} True when timestamps are effectively equal.
 */
function timestampsMatch (sourceNanoseconds, destNanoseconds) {
  const difference = sourceNanoseconds - destNanoseconds
  return difference >= -1000000n && difference <= 1000000n
}

/**
 * Checks whether source and destination metadata match for a regular file.
 *
 * @param {import('node:fs').BigIntStats} sourceStat - Source file stats.
 * @param {import('node:fs').BigIntStats} destStat - Destination file stats.
 * @returns {boolean} True when the destination already matches.
 */
function regularFileMatches (sourceStat, destStat) {
  return destStat.isFile() &&
    sourceStat.size === destStat.size &&
    timestampsMatch(sourceStat.mtimeNs, destStat.mtimeNs) &&
    permissionBits(sourceStat) === permissionBits(destStat)
}

/**
 * Checks whether regular files match apart from permission bits.
 *
 * @param {import('node:fs').BigIntStats} sourceStat - Source file stats.
 * @param {import('node:fs').BigIntStats} destStat - Destination file stats.
 * @returns {boolean} True when only permissions differ.
 */
function regularFileModeDiffersOnly (sourceStat, destStat) {
  return destStat.isFile() &&
    sourceStat.size === destStat.size &&
    timestampsMatch(sourceStat.mtimeNs, destStat.mtimeNs) &&
    permissionBits(sourceStat) !== permissionBits(destStat)
}

/**
 * Removes a path recursively without following symlinks.
 *
 * @param {string} targetPath - Path to remove.
 */
function removePathSync (targetPath) {
  const stat = lstatOrNull(targetPath)
  if (!stat) {
    return
  }
  if (!stat.isDirectory()) {
    fs.unlinkSync(targetPath)
    return
  }
  for (const name of fs.readdirSync(targetPath)) {
    removePathSync(path.join(targetPath, name))
  }
  fs.rmdirSync(targetPath)
}

/**
 * Ensures a destination directory exists and replaces non-directory conflicts.
 *
 * @param {string} destPath - Destination directory path.
 * @param {import('node:fs').BigIntStats} sourceStat - Source directory stats.
 */
function ensureDirectorySync (destPath, sourceStat) {
  const existing = lstatOrNull(destPath)
  if (existing && existing.isDirectory()) {
    return
  }
  if (existing) {
    removePathSync(destPath)
  }
  fs.mkdirSync(destPath, { recursive: true })
  fs.chmodSync(destPath, permissionBits(sourceStat))
}

/**
 * Generates a unique temporary path in the destination directory.
 *
 * @param {string} destPath - Final destination path.
 * @returns {string} Temporary sibling path.
 */
function nextTempPath (destPath) {
  tempSequence++
  return path.join(path.dirname(destPath), `.coralite-tmp-${process.pid}-${tempSequence}`)
}

/**
 * Removes a temporary file if it still exists.
 *
 * @param {string} tempPath - Temporary path to remove.
 */
function removeTempBestEffort (tempPath) {
  try {
    fs.rmSync(tempPath, { force: true })
  } catch {
  }
}

/**
 * Renames a temporary path over an existing destination, handling Windows replacement.
 *
 * @param {string} tempPath - Temporary path.
 * @param {string} destPath - Destination path.
 * @returns {Promise<void>} Resolves when replaced.
 */
async function renameReplacing (tempPath, destPath) {
  try {
    await rename(tempPath, destPath)
  } catch (error) {
    if (process.platform === 'win32' && (error.code === 'EEXIST' || error.code === 'EPERM')) {
      fs.rmSync(destPath, {
        recursive: true,
        force: true
      })
      await rename(tempPath, destPath)
      return
    }
    throw error
  }
}

/**
 * Atomically replaces a destination with a copy of a regular source file.
 *
 * @param {string} sourcePath - Source file path.
 * @param {string} destPath - Destination file path.
 * @param {import('node:fs').BigIntStats} sourceStat - Source file stats.
 * @returns {Promise<void>} Resolves when the copy is in place.
 */
async function writeRegularFile (sourcePath, destPath, sourceStat) {
  const existing = lstatOrNull(destPath)
  if (existing && existing.isDirectory()) {
    removePathSync(destPath)
  }
  const tempPath = nextTempPath(destPath)
  try {
    await copyFile(sourcePath, tempPath, constants.COPYFILE_FICLONE)
    fs.chmodSync(tempPath, permissionBits(sourceStat))
    const atimeSeconds = Number(sourceStat.atimeNs / 1000000n) / 1000
    const mtimeSeconds = Number(sourceStat.mtimeNs / 1000000n) / 1000
    await utimes(tempPath, atimeSeconds, mtimeSeconds)
    await renameReplacing(tempPath, destPath)
  } catch (error) {
    removeTempBestEffort(tempPath)
    throw error
  }
}

/**
 * Resolves the Windows symlink type for a source link target.
 *
 * @param {string} sourcePath - Source symlink path.
 * @param {string} target - Symlink target.
 * @returns {string|undefined} Symlink type for the platform.
 */
function symlinkTypeFor (sourcePath, target) {
  if (process.platform !== 'win32') {
    return undefined
  }
  try {
    const resolvedTarget = path.resolve(path.dirname(sourcePath), target)
    return lstatOrNull(resolvedTarget)?.isDirectory() ? 'dir' : 'file'
  } catch {
    return 'file'
  }
}

/**
 * Atomically replaces a destination with a symbolic link.
 *
 * @param {string} sourcePath - Source symlink path.
 * @param {string} destPath - Destination link path.
 * @param {string} target - Link target to preserve verbatim.
 * @returns {Promise<void>} Resolves when the link is in place.
 */
async function writeSymlink (sourcePath, destPath, target) {
  const existing = lstatOrNull(destPath)
  if (existing && existing.isDirectory()) {
    removePathSync(destPath)
  }
  const tempPath = nextTempPath(destPath)
  try {
    await symlink(target, tempPath, symlinkTypeFor(sourcePath, target))
    await renameReplacing(tempPath, destPath)
  } catch (error) {
    removeTempBestEffort(tempPath)
    throw error
  }
}

/**
 * Checks whether an error indicates unsupported hardlink creation.
 *
 * @param {NodeJS.ErrnoException} error - Filesystem error.
 * @returns {boolean} True when copying should fall back to an independent file.
 */
function isHardlinkUnsupported (error) {
  return error.code === 'EPERM' ||
    error.code === 'EOPNOTSUPP' ||
    error.code === 'ENOTSUP' ||
    error.code === 'EXDEV' ||
    error.code === 'ENOSYS' ||
    error.code === 'EINVAL' ||
    error.code === 'EMLINK'
}

/**
 * Atomically replaces a destination path with a hardlink to another output file.
 *
 * @param {string} linkTarget - Existing output path to link to.
 * @param {string} destPath - Destination output path.
 * @returns {Promise<void>} Resolves when the link is in place.
 */
async function writeHardlink (linkTarget, destPath) {
  const existing = lstatOrNull(destPath)
  if (existing && existing.isDirectory()) {
    removePathSync(destPath)
  }
  const tempPath = nextTempPath(destPath)
  try {
    await fs.promises.link(linkTarget, tempPath)
    await renameReplacing(tempPath, destPath)
  } catch (error) {
    removeTempBestEffort(tempPath)
    throw error
  }
}

/**
 * Creates a deferred promise whose rejection is pre-handled.
 *
 * @returns {{promise: Promise<void>, resolve: () => void, reject: (error: Error) => void}} Deferred controls.
 */
function createDeferred () {
  let resolve
  let reject
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  promise.catch(() => {
  })
  return {
    promise,
    resolve,
    reject
  }
}

/**
 * Incrementally synchronizes a public directory into a build output directory.
 *
 * @param {string} sourceDir - Public source directory.
 * @param {string} destDir - Destination output directory.
 * @param {Object} [options] - Synchronization options.
 * @param {(filePath: string) => void} [options.onFile] - Callback for every tracked output file or symlink.
 * @param {(change: { path: string, action: string }) => void} [options.onChange] - Callback for modified output paths.
 * @param {number} [options.concurrency=8] - Maximum concurrent file operations.
 * @param {number} [options.yieldEvery=512] - Entries processed between event-loop yields.
 * @returns {Promise<{ copied: number, unchanged: number, symlinks: number, hardlinks: number, modeChanges: number, bytesCopied: number }>} Sync summary.
 */
export async function syncPublicDirectory (sourceDir, destDir, options = {}) {
  const onFile = options.onFile || (() => {
  })
  const onChange = options.onChange || (() => {
  })
  const concurrency = options.concurrency || 8
  const yieldEvery = options.yieldEvery || 512
  const summary = {
    copied: 0,
    unchanged: 0,
    symlinks: 0,
    hardlinks: 0,
    modeChanges: 0,
    bytesCopied: 0
  }
  const rootStat = lstatOrNull(sourceDir)
  if (!rootStat) {
    return summary
  }
  if (!rootStat.isDirectory()) {
    throw new Error(`Public path is not a directory: ${sourceDir}`)
  }

  const hardlinkGroups = new Map()
  let pendingTasks = []
  let processedSinceYield = 0

  async function flushTasks () {
    if (pendingTasks.length === 0) {
      return
    }
    const batch = pendingTasks
    pendingTasks = []
    const results = await Promise.allSettled(batch.map(task => task()))
    const failed = results.find(result => result.status === 'rejected')
    if (failed) {
      throw failed.reason
    }
  }

  async function scheduleTask (task) {
    pendingTasks.push(task)
    if (pendingTasks.length >= concurrency) {
      await flushTasks()
    }
  }

  async function yieldIfNeeded () {
    processedSinceYield++
    if (processedSinceYield >= yieldEvery) {
      processedSinceYield = 0
      await new Promise(resolve => setImmediate(resolve))
    }
  }

  function countCopiedBytes (sourceStat) {
    summary.copied++
    summary.bytesCopied += Number(sourceStat.size)
  }

  function scheduleGroupUpdate (group, deferred, task) {
    return scheduleTask(async () => {
      try {
        await task()
        const updatedStat = lstatOrNull(group.canonicalDest)
        group.stat = updatedStat
        deferred.resolve()
      } catch (error) {
        deferred.reject(error)
        throw error
      }
    })
  }

  async function processRegularFile (sourcePath, destPath, sourceStat) {
    onFile(destPath)
    const destStat = lstatOrNull(destPath)

    if (sourceStat.nlink > 1n) {
      const groupKey = `${sourceStat.dev}:${sourceStat.ino}`
      const existingGroup = hardlinkGroups.get(groupKey)

      if (!existingGroup) {
        const group = {
          canonicalDest: destPath,
          ready: Promise.resolve(),
          stat: null,
          linkUnsupported: false
        }
        hardlinkGroups.set(groupKey, group)

        if (destStat && regularFileMatches(sourceStat, destStat)) {
          summary.unchanged++
          group.stat = destStat
          return
        }

        const deferred = createDeferred()
        group.ready = deferred.promise
        const modeOnly = Boolean(destStat && regularFileModeDiffersOnly(sourceStat, destStat))
        await scheduleGroupUpdate(group, deferred, async () => {
          await writeRegularFile(sourcePath, destPath, sourceStat)
          countCopiedBytes(sourceStat)
          if (modeOnly) {
            summary.modeChanges++
          }
          onChange({
            path: destPath,
            action: modeOnly ? 'mode' : 'copy'
          })
        })
        return
      }

      if (existingGroup.stat && destStat && destStat.isFile() &&
        destStat.dev === existingGroup.stat.dev &&
        destStat.ino === existingGroup.stat.ino) {
        summary.unchanged++
        return
      }

      await scheduleTask(async () => {
        await existingGroup.ready
        if (existingGroup.linkUnsupported) {
          const currentDest = lstatOrNull(destPath)
          if (currentDest && regularFileMatches(sourceStat, currentDest)) {
            summary.unchanged++
            return
          }
          await writeRegularFile(sourcePath, destPath, sourceStat)
          countCopiedBytes(sourceStat)
          onChange({
            path: destPath,
            action: 'copy'
          })
          return
        }

        let canonicalStat = existingGroup.stat
        if (!canonicalStat) {
          canonicalStat = lstatOrNull(existingGroup.canonicalDest)
          if (!canonicalStat) {
            throw new Error(`Missing hardlink canonical output: ${existingGroup.canonicalDest}`)
          }
          existingGroup.stat = canonicalStat
        }
        const latestDest = lstatOrNull(destPath)
        if (latestDest && latestDest.isFile() &&
          latestDest.dev === canonicalStat.dev &&
          latestDest.ino === canonicalStat.ino) {
          summary.unchanged++
          return
        }

        try {
          await writeHardlink(existingGroup.canonicalDest, destPath)
          summary.copied++
          summary.hardlinks++
          onChange({
            path: destPath,
            action: 'hardlink'
          })
        } catch (error) {
          if (!isHardlinkUnsupported(error)) {
            throw error
          }
          existingGroup.linkUnsupported = true
          const fallbackDest = lstatOrNull(destPath)
          if (fallbackDest && regularFileMatches(sourceStat, fallbackDest)) {
            summary.unchanged++
            return
          }
          await writeRegularFile(sourcePath, destPath, sourceStat)
          countCopiedBytes(sourceStat)
          onChange({
            path: destPath,
            action: 'copy'
          })
        }
      })
      return
    }

    if (destStat && regularFileMatches(sourceStat, destStat)) {
      summary.unchanged++
      return
    }

    const modeOnly = Boolean(destStat && regularFileModeDiffersOnly(sourceStat, destStat))
    await scheduleTask(async () => {
      await writeRegularFile(sourcePath, destPath, sourceStat)
      countCopiedBytes(sourceStat)
      if (modeOnly) {
        summary.modeChanges++
      }
      onChange({
        path: destPath,
        action: modeOnly ? 'mode' : 'copy'
      })
    })
  }

  async function processSymlink (sourcePath, destPath) {
    const target = fs.readlinkSync(sourcePath, 'utf8')
    onFile(destPath)
    const destStat = lstatOrNull(destPath)
    if (destStat && destStat.isSymbolicLink() && fs.readlinkSync(destPath, 'utf8') === target) {
      summary.unchanged++
      return
    }
    await scheduleTask(async () => {
      await writeSymlink(sourcePath, destPath, target)
      summary.copied++
      summary.symlinks++
      onChange({
        path: destPath,
        action: 'symlink'
      })
    })
  }

  const stack = [{
    sourcePath: sourceDir,
    destPath: destDir,
    stat: rootStat
  }]

  try {
    while (stack.length > 0) {
      const current = stack.pop()
      ensureDirectorySync(current.destPath, current.stat)
      for (const name of fs.readdirSync(current.sourcePath)) {
        const sourcePath = path.join(current.sourcePath, name)
        const destPath = path.join(current.destPath, name)
        const sourceStat = fs.lstatSync(sourcePath, { bigint: true })

        if (sourceStat.isDirectory()) {
          stack.push({
            sourcePath,
            destPath,
            stat: sourceStat
          })
        } else if (sourceStat.isSymbolicLink()) {
          await processSymlink(sourcePath, destPath)
        } else if (sourceStat.isFile()) {
          await processRegularFile(sourcePath, destPath, sourceStat)
        } else {
          throw new Error(`Unsupported public entry type: ${sourcePath}`)
        }
        await yieldIfNeeded()
      }
    }
    await flushTasks()
    return summary
  } catch (error) {
    pendingTasks = []
    throw error
  }
}
