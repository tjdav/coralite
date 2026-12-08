import '../setup.js'
import { describe, it, before } from 'node:test'
import assert from 'node:assert/strict'
import { listsPlugin } from '../../../plugins/lists.js'

describe('lists.createStore', () => {
  let createStore
  let bind

  before(async () => {
    const phase1 = await listsPlugin.client.context({})
    ;({ createStore, bind } = phase1({}))
  })

  it('keeps all() as a defensive copy', async () => {
    const store = createStore({ initial: [{ id: 1 }, { id: 2 }] })
    const snapshot = store.all()
    snapshot.pop()
    assert.equal(store.all().length, 2)
  })

  it('updates, removes and swaps items by key', () => {
    const store = createStore({
      initial: [{
        id: 1,
        label: 'a'
      }, {
        id: 2,
        label: 'b'
      }]
    })

    store.update(1, { label: 'A' })
    assert.deepEqual(store.all().map(item => item.label), ['A', 'b'])

    store.update(2, item => ({
      ...item,
      label: 'B'
    }))
    assert.deepEqual(store.all().map(item => item.label), ['A', 'B'])

    assert.equal(store.swap(1, 2), true)
    assert.deepEqual(store.all().map(item => item.id), [2, 1])

    assert.equal(store.remove(1), true)
    assert.deepEqual(store.all().map(item => item.id), [2])
  })

  it('replaces an existing key when the same item is appended again', () => {
    const store = createStore({
      initial: [{
        id: 1,
        label: 'old'
      }]
    })
    store.append({
      id: 1,
      label: 'new'
    })
    assert.deepEqual(store.all(), [{
      id: 1,
      label: 'new'
    }])
  })

  it('recreates elements when set() replaces items with the same keys', async () => {
    const container = document.createElement('div')
    const store = createStore({
      initial: [{
        id: 1,
        label: 'a'
      }, {
        id: 2,
        label: 'b'
      }]
    })
    let createCalls = 0

    bind({
      container,
      store,
      create (item) {
        createCalls++
        const el = document.createElement('span')
        el.textContent = item.label
        return el
      }
    })

    await new Promise(resolve => queueMicrotask(resolve))
    assert.equal(createCalls, 2)
    assert.deepEqual([...container.children].map(el => el.textContent), ['a', 'b'])

    store.set([{
      id: 1,
      label: 'A'
    }, {
      id: 2,
      label: 'B'
    }])
    await new Promise(resolve => queueMicrotask(resolve))

    assert.equal(createCalls, 4)
    assert.deepEqual([...container.children].map(el => el.textContent), ['A', 'B'])
  })

  it('exposes values() as the live internal array and all() as a copy', () => {
    const store = createStore({ initial: [{ id: 1 }] })
    const live = store.values()
    assert.equal(store.values(), live, 'values() returns the same array each call')
    store.append({ id: 2 })
    assert.equal(live.length, 2, 'values() reflects later mutations')
    assert.notEqual(store.all(), live, 'all() returns a distinct array')
  })

  it('reports get() and size from the current state', () => {
    const first = {
      id: 1,
      label: 'a'
    }
    const store = createStore({ initial: [first, { id: 2 }] })
    assert.equal(store.get(1), first)
    assert.equal(store.get(99), undefined)
    assert.equal(store.size, 2)
    store.remove(2)
    assert.equal(store.size, 1)
  })

  it('moves a re-appended duplicate key to the end of the order', () => {
    const store = createStore({
      initial: [{
        id: 1,
        label: 'old'
      }, {
        id: 2
      }]
    })
    store.append({
      id: 1,
      label: 'new'
    })
    assert.deepEqual(store.all().map(item => item.id), [2, 1])
  })

  it('applies appendMany and prependMany in argument order', () => {
    const store = createStore({ initial: [{ id: 1 }] })
    store.appendMany([{ id: 2 }, { id: 3 }])
    assert.deepEqual(store.all().map(item => item.id), [1, 2, 3])
    store.prependMany([{ id: -2 }, { id: -1 }])
    assert.deepEqual(store.all().map(item => item.id), [-2, -1, 1, 2, 3])
    store.prepend({ id: -3 })
    assert.deepEqual(store.all().map(item => item.id), [-3, -2, -1, 1, 2, 3])
  })

  it('coalesces batched changes into a single notification', async () => {
    const store = createStore({ initial: [{ id: 1 }, { id: 2 }] })
    const notifications = []
    store.subscribe(changes => notifications.push(changes))

    store.batch(() => {
      store.update(1, { label: 'A' })
      store.update(2, { label: 'B' })
    })

    assert.equal(notifications.length, 0, 'nothing is delivered synchronously')
    await new Promise(resolve => queueMicrotask(resolve))
    assert.equal(notifications.length, 1, 'one notification for the whole batch')
    assert.equal(notifications[0].length, 2)
  })

  it('delivers clear() as a single notification and empties the store', async () => {
    const store = createStore({ initial: [{ id: 1 }, { id: 2 }] })
    const notifications = []
    store.subscribe(changes => notifications.push(...changes))

    store.clear()
    assert.equal(store.size, 0)
    await new Promise(resolve => queueMicrotask(resolve))
    assert.deepEqual(notifications.map(change => change.type), ['clear'])
  })

  it('stops notifications after unsubscribe', async () => {
    const store = createStore({ initial: [{ id: 1 }] })
    let calls = 0
    const unsubscribe = store.subscribe(() => {
      calls++
    })
    unsubscribe()
    store.append({ id: 2 })
    await new Promise(resolve => queueMicrotask(resolve))
    assert.equal(calls, 0)
  })

  it('notifies the subscriber snapshot when one subscriber unsubscribes another', async () => {
    const store = createStore({ initial: [{ id: 1 }] })
    let firstCalls = 0
    let secondCalls = 0
    let unsubscribeSecond = null

    store.subscribe(() => {
      firstCalls++
      if (unsubscribeSecond) {
        unsubscribeSecond()
      }
    })
    unsubscribeSecond = store.subscribe(() => {
      secondCalls++
    })

    store.append({ id: 2 })
    await new Promise(resolve => queueMicrotask(resolve))
    assert.equal(firstCalls, 1)
    assert.equal(secondCalls, 1, 'the already-snapshotted subscriber still runs once')

    store.append({ id: 3 })
    await new Promise(resolve => queueMicrotask(resolve))
    assert.equal(firstCalls, 2)
    assert.equal(secondCalls, 1, 'the unsubscribed subscriber is not called again')
  })
})
