/**
 * Tests for config.js
 */

import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { defineConfig } from '../../../lib/server/config.js'

describe('config.js', () => {
  describe('defineConfig', () => {
    it('should return valid config with populated defaults', () => {
      const withPlugins = {
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: []
      }
      const resWithPlugins = defineConfig(withPlugins)
      assert.strictEqual(resWithPlugins.output, './dist')
      assert.strictEqual(resWithPlugins.components, './components')
      assert.strictEqual(resWithPlugins.pages, './pages')
      assert.strictEqual(resWithPlugins.public, 'public')
      assert.deepStrictEqual(resWithPlugins.plugins, [])

      const withoutPlugins = {
        output: './dist',
        components: './components',
        pages: './pages'
      }
      const resWithoutPlugins = defineConfig(withoutPlugins)
      assert.strictEqual(resWithoutPlugins.output, './dist')
      assert.strictEqual(resWithoutPlugins.public, 'public')
      assert.strictEqual(resWithoutPlugins.baseURL, '/')
      assert.strictEqual(resWithoutPlugins.mode, 'production')
      assert.strictEqual(resWithoutPlugins.cleanUrls, true)
    })

    it('should throw error when config is not an object', () => {
      assert.throws(() => defineConfig(null), /Config must be an object/)
      assert.throws(() => defineConfig(undefined), /Config must be an object/)
      assert.throws(() => defineConfig('string'), /Config must be an object/)
      assert.throws(() => defineConfig(123), /Config must be an object/)
    })

    it('should throw error when missing required property', () => {
      assert.throws(() => defineConfig({
        components: './components',
        pages: './pages'
      }), /Missing required config property: "output"/)

      assert.throws(() => defineConfig({
        output: './dist',
        pages: './pages'
      }), /Missing required config property: "components"/)

      assert.throws(() => defineConfig({
        output: './dist',
        components: './components'
      }), /Missing required config property: "pages"/)
    })

    it('should throw error when required property is not a string', () => {
      assert.throws(() => defineConfig({
        output: 123,
        components: './components',
        pages: './pages'
      }), /Config property "output" must be a string, received number/)

      assert.throws(() => defineConfig({
        output: './dist',
        components: {},
        pages: './pages'
      }), /Config property "components" must be a string, received object/)

      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: []
      }), /Config property "pages" must be a string, received object/)
    })

    it('should throw error when required property is empty string', () => {
      assert.throws(() => defineConfig({
        output: '   ',
        components: './components',
        pages: './pages'
      }), /Config property "output" cannot be empty/)

      assert.throws(() => defineConfig({
        output: './dist',
        components: '',
        pages: './pages'
      }), /Config property "components" cannot be empty/)
    })

    it('should throw error when plugins is not an array', () => {
      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: 'not-an-array'
      }), /Config property "plugins" must be an array, received string/)

      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: {}
      }), /Config property "plugins" must be an array, received object/)
    })

    it('should validate plugin objects in plugins array', () => {
      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [null]
      }), /Plugin at index 0 must be an object, received object/)

      // Valid plugin should not throw
      const validResult = defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [{ name: 'valid-plugin' }]
      })
      assert.deepStrictEqual(validResult.plugins, [{ name: 'valid-plugin' }])

      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [{ name: 123 }]
      }), /Plugin at index 0 must have a valid "name" property \(non-empty string\)/)

      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [{ name: '' }]
      }), /Plugin at index 0 must have a valid "name" property \(non-empty string\)/)
    })

    it('should validate multiple plugins in array', () => {
      const result = defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [
          { name: 'plugin1' },
          { name: 'plugin2' }
        ]
      })

      assert.strictEqual(result.plugins.length, 2)
      assert.strictEqual(result.plugins[0].name, 'plugin1')
      assert.strictEqual(result.plugins[1].name, 'plugin2')
    })

    describe('store validation', () => {
      it('should accept valid store config', () => {
        const config = defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          store: {
            user: null,
            theme: 'light',
            notifications: [],
            unreadCount: 0
          }
        })
        assert.deepStrictEqual(config.store, {
          user: null,
          theme: 'light',
          notifications: [],
          unreadCount: 0
        })
      })

      it('should throw error when store is not a plain object', () => {
        assert.throws(
          () => defineConfig({
            output: './dist',
            components: './components',
            pages: './pages',
            store: 'invalid'
          }),
          /Config property "store" must be a plain object/
        )

        assert.throws(
          () => defineConfig({
            output: './dist',
            components: './components',
            pages: './pages',
            store: ['array']
          }),
          /Config property "store" must be a plain object/
        )
      })

      it('should throw error when store key is not a valid identifier', () => {
        assert.throws(
          () => defineConfig({
            output: './dist',
            components: './components',
            pages: './pages',
            store: {
              'user-name': 'Alice'
            }
          }),
          /Invalid key "user-name" in store config/
        )
      })

      it('should throw error when store value is not serializable', () => {
        assert.throws(
          () => defineConfig({
            output: './dist',
            components: './components',
            pages: './pages',
            store: {
              fn () {
              }
            }
          }),
          /Non-serializable value in store config/
        )
      })
    })

    it('should throw error for invalid plugin at specific index', () => {
      assert.throws(() => defineConfig({
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [
          { name: 'valid' },
          { name: 456 },
          { name: 'another-valid' }
        ]
      }), /Plugin at index 1 must have a valid "name" property \(non-empty string\)/)
    })

    it('should preserve valid config with all state', () => {
      const fullConfig = {
        output: './dist',
        components: './components',
        pages: './pages',
        plugins: [
          { name: 'plugin1' },
          { name: 'plugin2' }
        ]
      }

      const result = defineConfig(fullConfig)
      assert.strictEqual(result.output, fullConfig.output)
      assert.strictEqual(result.components, fullConfig.components)
      assert.strictEqual(result.pages, fullConfig.pages)
      assert.deepStrictEqual(result.plugins, fullConfig.plugins)
      assert.strictEqual(result.public, 'public')
    })

    describe('testing and mocks validation', () => {
      it('should allow valid testing mode and mocks configuration', () => {
        const config = {
          output: './dist',
          components: './components',
          pages: './pages',
          mode: 'testing',
          testing: {
            mocks: {
              components: {
                'my-component': {
                  server: async () => ({ mocked: true })
                }
              },
              plugins: {
                'my-plugin': {
                  server: {
                    context: { foo: 'bar' }
                  },
                  client: {
                    context: { baz: 'qux' }
                  }
                }
              }
            }
          }
        }
        const result = defineConfig(config)
        assert.strictEqual(result.mode, 'testing')
        assert.deepStrictEqual(result.testing, config.testing)
      })

      it('should throw error when testing is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: 'not-an-object'
        }), /Config property "testing" must be an object/)
      })

      it('should throw error when testing.mocks is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: 'not-an-object'
          }
        }), /Config property "testing.mocks" must be an object/)
      })

      it('should throw error for invalid key in testing.mocks', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              'invalid-key': {}
            }
          }
        }), /Invalid key "invalid-key" in testing.mocks/)
      })

      it('should throw error when testing.mocks.components is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              components: 'not-an-object'
            }
          }
        }), /Config property "testing.mocks.components" must be an object/)
      })

      it('should throw error when a component mock definition is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              components: {
                'my-component': 'not-an-object'
              }
            }
          }
        }), /Mock for component "my-component" must be an object/)
      })

      it('should throw error when component mock.server is defined but is not a function', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              components: {
                'my-component': {
                  server: 'not-a-function'
                }
              }
            }
          }
        }), /Mock server for component "my-component" must be a function/)
      })

      it('should throw error when testing.mocks.plugins is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              plugins: 'not-an-object'
            }
          }
        }), /Config property "testing.mocks.plugins" must be an object/)
      })

      it('should throw error when a plugin mock definition is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              plugins: {
                'my-plugin': 'not-an-object'
              }
            }
          }
        }), /Mock for plugin "my-plugin" must be an object/)
      })

      it('should throw error when plugin mock server is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              plugins: {
                'my-plugin': {
                  server: 'not-an-object'
                }
              }
            }
          }
        }), /Mock server for plugin "my-plugin" must be an object/)
      })

      it('should throw error when plugin mock server context is not an object', () => {
        assert.throws(() => defineConfig({
          output: './dist',
          components: './components',
          pages: './pages',
          testing: {
            mocks: {
              plugins: {
                'my-plugin': {
                  server: {
                    context: 'not-an-object'
                  }
                }
              }
            }
          }
        }), /Mock server context for plugin "my-plugin" must be an object/)
      })
    })

    describe('dev options', () => {
      const base = {
        output: './dist',
        components: './components',
        pages: './pages'
      }

      it('accepts valid dev options', () => {
        const config = defineConfig({
          ...base,
          dev: {
            maxPages: 100,
            limit: 50,
            maxCacheEntries: 0,
            routeFilter: () => true
          }
        })
        assert.equal(config.dev.maxPages, 100)
        assert.equal(config.dev.limit, 50)
        assert.equal(config.dev.maxCacheEntries, 0)
        assert.equal(typeof config.dev.routeFilter, 'function')
      })

      it('rejects non-object dev config', () => {
        assert.throws(() => defineConfig({
          ...base,
          dev: 'nope'
        }), /Config property "dev" must be an object/)
      })

      it('rejects invalid cap and cache values', () => {
        assert.throws(() => defineConfig({
          ...base,
          dev: { maxPages: -1 }
        }), /Config property "dev.maxPages" must be a non-negative integer/)
        assert.throws(() => defineConfig({
          ...base,
          dev: { limit: 1.5 }
        }), /Config property "dev.limit" must be a non-negative integer/)
        assert.throws(() => defineConfig({
          ...base,
          dev: { maxCacheEntries: 'many' }
        }), /Config property "dev.maxCacheEntries" must be a non-negative integer/)
      })

      it('rejects a non-function routeFilter', () => {
        assert.throws(() => defineConfig({
          ...base,
          dev: { routeFilter: true }
        }), /Config property "dev.routeFilter" must be a function/)
      })

      it('accepts dev.watch.ignored as string or string array', () => {
        const withString = defineConfig({
          ...base,
          dev: { watch: { ignored: '**/public/**' } }
        })
        assert.equal(withString.dev.watch.ignored, '**/public/**')

        const withArray = defineConfig({
          ...base,
          dev: { watch: { ignored: ['**/public/**', '**/tmp/**'] } }
        })
        assert.deepEqual(withArray.dev.watch.ignored, ['**/public/**', '**/tmp/**'])
      })

      it('rejects invalid dev.watch config', () => {
        assert.throws(() => defineConfig({
          ...base,
          dev: { watch: true }
        }), /Config property "dev.watch" must be an object/)

        assert.throws(() => defineConfig({
          ...base,
          dev: { watch: [] }
        }), /Config property "dev.watch" must be an object/)

        assert.throws(() => defineConfig({
          ...base,
          dev: { watch: { ignored: 123 } }
        }), /Config property "dev.watch.ignored" must be a string or an array of strings/)

        assert.throws(() => defineConfig({
          ...base,
          dev: { watch: { ignored: ['ok', 1] } }
        }), /Config property "dev.watch.ignored" must be a string or an array of strings/)

        assert.throws(() => defineConfig({
          ...base,
          dev: { watch: { ignored: '' } }
        }), /Config property "dev.watch.ignored" cannot be an empty string/)

        assert.throws(() => defineConfig({
          ...base,
          dev: { watch: { ignored: ['**/ok/**', ''] } }
        }), /Config property "dev.watch.ignored" cannot contain empty strings/)
      })
    })
  })
})
