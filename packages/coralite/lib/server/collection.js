import path from 'node:path'
import { getHtmlFile } from './utils/html.js'
import { CoraliteError } from '../shared/errors.js'
import { access } from 'node:fs/promises'
import { existsSync } from 'node:fs'

/**
 * @import {
 *  CoraliteCollectionEventDelete,
 *  CoraliteCollectionEventSet,
 *  CoraliteCollectionEventUpdate,
 *  CoraliteCollectionItem,
 *  HTMLData } from '../../types/index.js'
 */

/**
 * Represents a collection of documents with methods to organize and retrieve them.
 * Maintains three views: flat list, path-based grouping, and ID lookup.
 * @class
 * @param {Object} [options={}] - Options for configuring the collection
 * @param {string} [options.rootDir=''] - The root directory path for the collection
 * @param {boolean} [options.allowMissingRoot=false] - Allow a missing root directory without throwing
 * @param {CoraliteCollectionEventSet} [options.onSet] - Event handler for when documents are set
 * @param {CoraliteCollectionEventUpdate} [options.onUpdate] - Event handler for when documents are updated
 * @param {CoraliteCollectionEventDelete} [options.onDelete] - Event handler for when documents are deleted
 */
function CoraliteCollection (options = { rootDir: '' }) {
  /**
   * Root directory where collection items are located
   */
  this.rootDir = path.join(options.rootDir)

  if (!options.allowMissingRoot && !existsSync(this.rootDir)) {
    throw new CoraliteError('Root directory was not found: ' + this.rootDir, {
      filePath: this.rootDir
    })
  }

  /**
   * An array of HTMLData objects representing the list of documents.
   * @type {CoraliteCollectionItem[]}
   */
  this.list = []

  /**
   * An object mapping paths to arrays of HTMLData objects.
   * Used for grouping documents by their file path.
   * @type {Object.<string, CoraliteCollectionItem[]>}
   */
  this.listByPath = Object.create(null)

  /**
   * An object mapping unique identifiers to HTMLData objects.
   * Used for quick lookup of documents by their identifier.
   * @type {Object.<string, CoraliteCollectionItem>}
   */
  this.collection = Object.create(null)

  /**
   * Internal WeakMap mapping document objects to their current index in this.list.
   * @type {WeakMap<CoraliteCollectionItem, number>}
   */
  this._itemIndex = new WeakMap()

  /**
   * Callback triggered when setting a new item
   * @type {CoraliteCollectionEventSet | undefined}
   */
  this._onSet = options.onSet

  /**
   * Callback triggered when updating an existing item
   * @type {CoraliteCollectionEventUpdate | undefined}
   */
  this._onUpdate = options.onUpdate

  /**
   * Callback triggered when deleting an item
   * @type {CoraliteCollectionEventDelete | undefined}
   */
  this._onDelete = options.onDelete
}

/**
 * Adds or updates an HTMLData object in the collection and associated lists.
 * If the item already exists, it will be updated in all views.
 * @param {HTMLData|string} value - The HTMLData object to be added or updated.
 * @returns {Promise<CoraliteCollectionItem>} The modified document
 */
CoraliteCollection.prototype.setItem = async function (value) {
  const item = typeof value === 'string' ? await this._loadByPath(value) : value

  /** @type {any} */
  const anyItem = item
  if (anyItem && typeof anyItem === 'object' && anyItem.virtual && !anyItem.path) {
    let id = anyItem.name || anyItem.tag
    if (!id && typeof anyItem.content === 'string') {
      const match = anyItem.content.match(/<template\s+[^>]*id=["']([^"']+)["']/i)
      if (match) {
        id = match[1]
      }
    }
    id = id || 'virtual-component'
    anyItem.path = {
      pathname: `virtual:${id}/${id}.html`,
      filename: `${id}.html`,
      dirname: `virtual:${id}`
    }
  }

  if (!item || !item.path) {
    throw new CoraliteError('Valid HTMLData object must be provided')
  }

  const pathname = item.path.pathname
  const dirname = item.path.dirname
  const originalValue = this.collection[pathname]

  /** @type {CoraliteCollectionItem} */
  const documentValue = item

  if (!originalValue) {
    // handle pre-set hook if defined
    if (typeof this._onSet === 'function') {
      const result = await this._onSet(item)

      // abort adding item
      if (!result) {
        return
      }

      documentValue.result = result.value

      if (result.state) {
        documentValue.state = result.state
      }

      if (result.type === 'page' || result.type === 'component') {
        documentValue.type = result.type
      }

      // update collection using ID from hook result if available
      if (typeof result.id === 'string' && result.id) {
        this.collection[result.id] = documentValue
      }

      if (documentValue.result && typeof documentValue.result === 'object') {
        documentValue.result.path = documentValue.path
      }
    }

    // always update the collection with current pathname
    this.collection[pathname] = documentValue

    // initialize directory list if it doesn't exist
    if (!this.listByPath[dirname]) {
      this.listByPath[dirname] = []
    }

    // add to directory-specific and general lists directly
    // unique insertion is already guaranteed by this.collection[pathname] guard above
    this.listByPath[dirname].push(documentValue)
    this.list.push(documentValue)
    this._itemIndex.set(documentValue, this.list.length - 1)
  } else {
    return this.updateItem(item)
  }

  return documentValue
}

/**
 * Removes an HTMLData object from the collection and associated lists.
 * Accepts either an HTMLData object or a pathname string.
 * @param {HTMLData | string} value - The HTMLData object or a pathname to be removed.
 * @throws {Error} If invalid input is provided
 */
CoraliteCollection.prototype.deleteItem = async function (value) {
  if (!value) {
    throw new CoraliteError('Valid pathname must be provided')
  }

  let pathname
  let dirname
  let valuesByPath
  let originalValue

  if (typeof value !== 'string' && value.path) {
    pathname = value.path.pathname
    dirname = value.path.dirname
    valuesByPath = this.listByPath[dirname]
    originalValue = value
  } else if (typeof value === 'string') {
    pathname = value
    dirname = path.dirname(pathname)
    valuesByPath = this.listByPath[dirname]
    originalValue = this.collection[pathname]
  } else {
    throw new CoraliteError('Valid pathname must be provided')
  }

  if (!originalValue) {
    // item not found, nothing to delete
    return
  }

  // Resolve actual dirname from the document object if deleting by custom ID string
  if (originalValue.path?.dirname && dirname !== originalValue.path.dirname) {
    dirname = originalValue.path.dirname
    valuesByPath = this.listByPath[dirname]
  }

  if (typeof this._onDelete === 'function') {
    await this._onDelete(originalValue)
  }

  // remove the document from the collection
  // also check if it's stored under a different ID (from hook result)
  for (const key in this.collection) {
    if (this.collection[key] === originalValue) {
      delete this.collection[key]
    }
  }

  // list deletion via swap-with-last
  const listIndex = this._itemIndex.get(originalValue) ?? -1
  if (listIndex !== -1) {
    const lastIdx = this.list.length - 1
    if (listIndex !== lastIdx) {
      const lastItem = this.list[lastIdx]
      this.list[listIndex] = lastItem
      this._itemIndex.set(lastItem, listIndex)
    }
    this.list.pop()
    this._itemIndex.delete(originalValue)
  } else {
    // Fallback if item was inserted before WeakMap initialized or mutated externally
    const fallbackIdx = this.list.indexOf(originalValue)
    if (fallbackIdx !== -1) {
      this.list.splice(fallbackIdx, 1)
    }
  }

  // Remove from by-path grouping (per-directory arrays are small
  if (valuesByPath) {
    const pathIndex = valuesByPath.indexOf(originalValue)
    if (pathIndex !== -1) {
      valuesByPath.splice(pathIndex, 1)
    }

    // clean up empty directory arrays
    if (valuesByPath.length === 0) {
      delete this.listByPath[dirname]
    }
  }
}

/**
 * Updates an existing HTMLData object in the collection.
 * If the document does not exist, it will be added using the set method.
 * @param {CoraliteCollectionItem|string} value - The HTMLData object to be updated or added.
 * @throws {Error} If invalid input is provided
 */
CoraliteCollection.prototype.updateItem = async function (value) {
  const item = typeof value === 'string' ? await this._loadByPath(value) : value

  if (!item || !item.path) {
    throw new CoraliteError('Valid HTMLData object must be provided')
  }

  const pathname = item.path.pathname
  const originalValue = this.collection[pathname]

  if (!originalValue) {
    // if the document does not exist, add it using the set method
    return this.setItem(item)
  }

  if (typeof this._onUpdate === 'function') {
    const result = await this._onUpdate(item, originalValue)

    // abort update
    if (!result) {
      return originalValue
    }

    // handle callback result
    if (result && typeof result === 'object') {
      // if result has a value property, use it
      if (result.value !== undefined) {
        originalValue.result = result.value
      } else {
        originalValue.result = result
      }

      // update type if provided
      if (result.type === 'page' || result.type === 'component') {
        originalValue.type = result.type
      }
    } else {
      originalValue.result = result
    }
  }

  // update core state
  if (item.content !== undefined) {
    originalValue.content = item.content
  }

  // update path information if it changed
  if (item.path && item.path !== originalValue.path) {
    originalValue.path = item.path
  }

  // update type if explicitly set
  if (item.type) {
    originalValue.type = item.type
  }

  // update any additional state
  if (item.state !== undefined) {
    originalValue.state = item.state
  }

  // update ISR related fields
  if (item.cacheKey !== undefined) {
    originalValue.cacheKey = item.cacheKey
  } else if (item.revision !== undefined) {
    originalValue.cacheKey = String(item.revision)
  }
  if (item.revision !== undefined) {
    originalValue.revision = item.revision
  }
  if (item.volatile !== undefined) {
    originalValue.volatile = item.volatile
  }
  if (item.virtual !== undefined) {
    originalValue.virtual = item.virtual
  }

  if (originalValue.result && typeof originalValue.result === 'object') {
    originalValue.result.path = originalValue.path
  }

  return originalValue
}

/**
 * Retrieves an item by its unique identifier
 * @param {string} id - Unique identifier of the item
 * @returns {CoraliteCollectionItem | undefined} The found item or undefined
 */
CoraliteCollection.prototype.getItem = function (id) {
  let targetId = id
  if (!this.collection[targetId] && targetId.endsWith('html')) {
    targetId = path.join(this.rootDir, targetId)
  }

  return this.collection[targetId]
}

/**
 * Retrieves a list of items grouped by directory path
 * @param {string} dirname - Directory name to look up
 * @returns {CoraliteCollectionItem[] | undefined} A copy of the item list or undefined
 */
CoraliteCollection.prototype.getListByPath = function (dirname) {
  const list = this.listByPath[dirname]

  if (list) {
    return list.slice()
  }
}

/**
 * Loads a collection item by its file path.
 *
 * @param {string} filepath - The path to the collection item file
 * @returns {Promise<HTMLData>} A promise that resolves to the loaded item object
 * @throws {Error} If the file cannot be found at either the provided path or within the root directory
 */
CoraliteCollection.prototype._loadByPath = async function (filepath) {
  let resolvedPath = filepath
  try {
    await access(resolvedPath)
  } catch {
    try {
      resolvedPath = path.join(this.rootDir, filepath)

      await access(resolvedPath)
    } catch {
      throw new CoraliteError('Could not find collection item: ' + filepath, {
        filePath: filepath
      })
    }
  }

  const content = await getHtmlFile(resolvedPath)

  return {
    type: 'page',
    content,
    path: {
      pathname: resolvedPath,
      dirname: path.dirname(resolvedPath),
      filename: path.basename(resolvedPath)
    }
  }
}

export default CoraliteCollection
