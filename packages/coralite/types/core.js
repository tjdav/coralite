
/**
 * @import { CoraliteModuleDefinitions } from './module.js'
 * @import { CoralitePluginInstance } from './plugin.js'
 * @import { Attribute } from './component.js'
 * @import { DomSerializerOptions } from 'dom-serializer'
 * @import { CoraliteAnyNode, CoraliteComponentRoot } from './dom.js'
 * @import { ScriptContent } from './script.js'
 * @import { CoraliteCollectionItem, CoraliteCollection } from './collection.js'
 */

/**
 * Represents HTML file data including path and raw content.
 * @typedef {Object} HTMLData
 * @property {'page'|'component'} [type] - The type of HTML file. 'page' for main pages, 'component' for reusable components.
 * @property {CoraliteModuleDefinitions} [state] - The initial values for the HTML module.
 * @property {CoraliteFilePath} path - The file's path information within the project structure.
 * @property {string} [content] - The raw HTML string contents of the file (optional, may be omitted for templates).
 * @property {boolean} [virtual] - Indicates if the file is virtual (in-memory) rather than from the filesystem.
 * @property {string} [cacheKey] - Cache key for ISR.
 * @property {string | number} [revision] - Revision alias for the virtual page cache key.
 * @property {boolean} [volatile] - Volatile flag for ISR.
 */

/**
 * Represents a file's path structure within the project.
 * @typedef {Object} CoraliteFilePath
 * @property {string} pathname - Full relative path from the project root to the file.
 * @property {string} dirname - Directory name containing the file.
 * @property {string} filename - The base file name (including extension).
 */

/**
 * Defines root directories for pages and components in a Coralite project.
 * @typedef {Object} CoralitePath
 * @property {string} pages - The path to the root pages directory
 * @property {string} components - The path to the root components directory
 */

/**
 * @typedef {'script' | 'link' | 'meta'} CoraliteAssetInjectType
 */

/**
 * @typedef {'head-start' | 'head-end' | 'body-start' | 'body-end'} CoraliteAssetInjectPlacement
 */

/**
 * @typedef {Object} CoraliteAssetInjectOptions
 * @property {CoraliteAssetInjectType} [type] - Injected tag type ('script', 'link', 'meta').
 * @property {CoraliteAssetInjectPlacement} [placement='head-end'] - Tag placement position in DOM.
 * @property {boolean | 'sha256' | 'sha384' | 'sha512'} [sri=false] - SRI calculation flag or hash algorithm.
 * @property {string | string[]} [pages=['*']] - Glob or path pattern(s) for pages to receive the injected asset.
 * @property {Record<string, string>} [attributes] - Additional attributes to set on the HTML tag.
 * @property {string} [rel] - Rel attribute for 'link' tags.
 * @property {string} [name] - Name attribute for 'meta' tags.
 * @property {string} [http-equiv] - Http-equiv attribute for 'meta' tags.
 * @property {string} [content] - Content attribute for 'meta' tags or inline content.
 */

/**
 * @typedef {Object} CoraliteStaticAsset
 * @property {string} [pkg] - The package name to copy assets from.
 * @property {string} [path] - The path to the asset within the package.
 * @property {string} dest - The destination path for the asset in the output directory.
 * @property {string} [src] - The absolute path to the source file (bypasses package resolution).
 * @property {string | Buffer} [content] - Direct content string or buffer for in-memory assets.
 * @property {boolean | CoraliteAssetInjectOptions} [inject] - Declarative asset injection configuration.
 */

/**
 * @typedef {Object} CoraliteInjectedTagOptions
 * @property {'script' | 'link' | 'meta'} [type] - Injected tag type.
 * @property {string} [src] - External script src or link href.
 * @property {string} [content] - Inline script/style or meta content.
 * @property {CoraliteAssetInjectPlacement} [placement='head-end'] - Tag placement position in DOM.
 * @property {boolean | 'sha256' | 'sha384' | 'sha512'} [sri=false] - SRI hash algorithm or boolean flag.
 * @property {string | string[]} [pages=['*']] - Glob or path pattern(s) for page matching.
 * @property {Record<string, string>} [attributes] - HTML attributes.
 * @property {string} [dest] - Destination path of asset for SRI reading.
 */

/**
 * Error or warning data passed to the onError callback.
 * @typedef {Object} CoraliteErrorData
 * @property {'WARN'|'ERR'|'LOG'} level - The severity level.
 * @property {string} [type] - Optional warning/error type identifier.
 * @property {string} [code] - Diagnostic error code.
 * @property {string} message - The message describing the error or warning.
 * @property {Error} [error] - Optional error object for tracing.
 * @property {string} [componentId] - The ID of the component where the error occurred.
 * @property {string} [filePath] - The path to the file where the error occurred.
 * @property {string} [instanceId] - The unique ID of the component instance.
 * @property {string} [pagePath] - The path to the page being rendered.
 * @property {string} [path] - The path to the data property where the error occurred.
 * @property {number} [line] - The line number where the error occurred.
 * @property {number} [column] - The column number where the error occurred.
 * @property {string} [stackFile] - The file name from the stack trace.
 */

/**
 * Callback function for handling errors and warnings.
 * @callback CoraliteOnError
 * @param {CoraliteErrorData} data - The error or warning data.
 * @returns {void}
 */

/**
 * @typedef {Object} CoraliteComponentBuildDetail
 * @property {string} id - The ID of the component.
 * @property {'built' | 'skipped'} status - The build status of the component.
 * @property {string} [reason] - The reason for the build status.
 */

/**
 * @typedef {Object} CoraliteComponentBuildInfo
 * @property {number} completed - The number of components that were built.
 * @property {number} skipped - The number of components that were skipped.
 * @property {CoraliteComponentBuildDetail[]} details - Detailed build information for each component.
 */

/**
 * @typedef {Object} CoraliteCSPConfig
 * @property {boolean} [enabled] - Whether CSP logic is active.
 * @property {string | ((context: any) => string)} [nonce] - Nonce string or provider function.
 * @property {'sha256' | 'sha384' | 'sha512'} [hashAlgorithm='sha256'] - CSP hash algorithm.
 * @property {boolean} [injectMeta=false] - Whether to inject <meta http-equiv="Content-Security-Policy"> tag.
 * @property {boolean} [reportOnly=false] - Whether to use Content-Security-Policy-Report-Only.
 * @property {boolean} [externalScripts=false] - Whether to externalize inline scripts.
 * @property {boolean} [externalStyles=false] - Whether to externalize inline styles.
 * @property {boolean} [noInline=false] - Whether to forbid any inline script, import map, or inline handler, producing strict no-inline output (implies externalScripts).
 * @property {Record<string, string | string[]>} [directives] - Custom CSP directives.
 * @property {{ development?: CoraliteCSPConfig, testing?: CoraliteCSPConfig, production?: CoraliteCSPConfig }} [modes] - Per-mode CSP overrides.
 */

/**
 * @typedef {Object} CoraliteCSPResult
 * @property {'nonce' | 'hash' | 'external'} mode - CSP execution mode.
 * @property {string | null} nonce - Nonce value if active.
 * @property {string[]} scriptHashes - Generated script hashes.
 * @property {string[]} styleHashes - Generated style hashes.
 * @property {string} header - Formatted CSP directive string.
 * @property {Record<string, string | string[]>} directives - Merged directives map.
 */

/**
 * @typedef {Object} CoraliteConfig
 * @property {string} [output='.coralite'] - The path to the output directory where built files will be placed.
 * @property {string} components - The path to the directory containing Coralite components.
 * @property {string} pages - The path to the directory containing pages that will be rendered using the provided templates.
 * @property {string | CoraliteFixturesConfig} [fixtures] - Testing fixtures configuration.
 * @property {string[]} [exclude] - Array of glob or path patterns to exclude from page discovery.
 * @property {string} [public='public'] - The path to the public assets directory.
 * @property {CoralitePluginInstance[]} [plugins] - Optional array of plugin instances to extend Coralite functionality.
 * @property {number} [concurrency] - The maximum number of concurrent page render operations.
 * @property {string} [baseURL] - Optional base URL for asset paths. Defaults to '/'.
 * @property {CoraliteStaticAsset[]} [assets] - Static assets to copy during build.
 * @property {Array<string | Attribute>} [ignoreByAttribute] - An array of attribute names and values to ignore by element type.
 * @property {Array<string | Attribute>} [skipRenderByAttribute] - An array of attribute names and values to skip rendering by element type.
 * @property {string[]} [ignoreTags] - An array of custom element tag names to skip during validation.
 * @property {CoraliteOnError} [onError] - Optional callback function for handling errors and warnings.
 * @property {(info: CoraliteComponentBuildInfo) => void | Promise<void>} [onComponentBuild] - Optional callback function for handling component build reporting.
 * @property {string[]} [externalStyles] - Global styles to inject into every page
 * @property {'production' | 'development' | 'testing'} [mode='production'] - Build mode: "production", "development", or "testing"
 * @property {boolean} [preserveTestId] - Whether to preserve data-testid in production.
 * @property {CoraliteTestingConfig} [testing] - Configuration for testing mode.
 * @property {CoraliteCSPConfig} [csp] - Configuration for Content Security Policy.
 * @property {'all' | 'none' | string[]} [compilerOptimizations='all'] - Compiler optimizations flag ("all", "none", or array of strings).
 * @property {boolean} [cleanUrls=true] - Whether output URLs and route paths are directory-style (clean) or file-style.
 * @property {boolean} [viewTransitions=true] - View transitions flag.
 * @property {boolean} [suppressValidationWarnings] - Whether to suppress attribute validation warning messages.
 * @property {boolean} [incremental=true] - Whether to skip rebuilding unchanged pages and components.
 * @property {'signal' | 'proxy'} [reactivity='signal'] - Reactivity mode.
 * @property {'full' | 'minimal'} [reconcile='full'] - Reconcile mode.
 * @property {'full' | 'minimal'} [listStrategy='full'] - Reconciliation strategy.
 * @property {string} [projectRoot] - The root directory of the project.
 * @property {string} [cacheDir] - Directory used to persist the incremental build manifest. Defaults to `<projectRoot>/.coralite`.
 * @property {number} [manifestShards] - Experimental hash buckets for sharded manifest storage; 1 keeps a single compact JSON file. Current benchmarks show no wall-clock benefit over the compact default.
 * @property {CoraliteI18nConfig} [i18n] - Locale chunks for plugin client config overrides.
 * @property {CoralitePath} [path] - Internal path mapping.
 * @property {{ port?: number, host?: string, proxy?: CoraliteProxyConfig }} [server] - Development server options. `proxy` is ignored by production builds.
 * @property {CoraliteDevConfig} [dev] - Development-server route and cache controls.
 * @property {{ input?: string[], processors?: Object }} [styles] - Script-specific styles options.
 * @property {{ concurrency?: number, manifestShards?: number, workers?: number|'auto' }} [build] - Script-specific build options. `workers` renders large production builds across worker threads (default: 1).
 * @property {Record<string, any>} [store] - Global store config shape and initial values.
 */

/**
 * Options for one development server proxy prefix.
 *
 * @typedef {Object} CoraliteProxyEntry
 * @property {string} target - Upstream origin, optionally with a base pathname (http:, https:, ws:, or wss: URL).
 * @property {boolean} [changeOrigin=false] - Rewrite the upstream Host header to the target host.
 * @property {boolean} [secure=true] - Verify upstream TLS certificates.
 * @property {boolean} [ws=false] - Also proxy WebSocket upgrade requests matching this prefix.
 * @property {(path: string) => string} [rewrite] - Synchronous rewrite for the request path including query.
 * @property {Record<string, string>} [headers] - Extra headers sent upstream.
 * @property {number} [timeout] - Upstream inactivity timeout in milliseconds for HTTP proxy requests.
 */

/**
 * Development server proxy table keyed by path prefix. Values may be a target
 * URL string shorthand or a full proxy entry.
 *
 * @typedef {Record<string, string | CoraliteProxyEntry>} CoraliteProxyConfig
 */

/**
 * Development-server file watcher options. Ignored by production builds.
 *
 * @typedef {Object} CoraliteDevWatchConfig
 * @property {string | string[]} [ignored] - Additional glob patterns to ignore (merged with defaults like node_modules and .git).
 */

/**
 * Development-server route and cache controls. Ignored by production builds.
 *
 * @typedef {Object} CoraliteDevConfig
 * @property {number} [maxPages] - Maximum dynamic outputs exposed in development.
 * @property {number} [limit] - Alias for maxPages.
 * @property {number} [maxCacheEntries=256] - Maximum rendered page entries retained. `0` disables caching.
 * @property {(context: { params: Object, page: Object, index: number, app: CoraliteInstance }) => boolean} [routeFilter] - Predicate that filters enumerated dynamic paths before the cap is applied.
 * @property {CoraliteDevWatchConfig} [watch] - File watcher options.
 */

/**
 * Locale-specific client config chunking.
 *
 * @typedef {Object} CoraliteI18nConfig
 * @property {string[]} [locales] - Locales that get a dedicated config chunk.
 * @property {string} [defaultLocale='en'] - Locale used by pages without a route locale.
 */

/**
 * User authoring configuration before normalization by defineConfig.
 * @typedef {Omit<CoraliteConfig, 'pages'> & { pages: string | { dir: string, exclude?: string[] } }} CoraliteUserConfig
 */

/**
 * @typedef {Object} CoraliteCliOptions
 * @property {boolean} [dev] - Start development server with hot-reloading.
 * @property {boolean} [build] - Build coralite site for production deployment.
 * @property {boolean} [verbose] - Enable verbose logging output.
 * @property {boolean} [clean] - Clear the output directory before building.
 * @property {boolean} [incremental] - Enable or disable incremental build change detection.
 * @property {string} [incrementalSource] - Source of the incremental option.
 * @property {string[]} [assets] - Static assets mapping passed via CLI.
 * @property {string} [workers] - Worker thread count or "auto" passed via CLI.
 */

/**
 * @typedef {Object} CoraliteBuildOptions
 * @property {number} [maxConcurrent] - The maximum number of concurrent page render and write operations.
 * @property {AbortSignal} [signal] - An AbortSignal to cancel the build operation.
 * @property {Object.<string, any>} [variables] - Local variables for the page
 * @property {Object[]} [dynamicPaths] - Internal development filter for enumerated dynamic outputs.
 * @property {boolean} [incremental] - Override configuration setting for skipping unchanged builds.
 * @property {boolean} [skipAfterBuildHooks] - Internal: suppress the onAfterBuild hook trigger (used by isolated build workers).
 * @property {boolean} [failOnError=true] - Whether to throw CoraliteBuildError if any page rendering fails.
 * @property {boolean} [continueOnError] - Alias for failOnError: false.
 * @property {(info: CoraliteComponentBuildInfo) => void | Promise<void>} [onComponentBuild] - Optional callback function for handling component build reporting.
 */

/**
 * @typedef {Object} CoraliteBuildResult
 * @property {'page'} type - The type of result.
 * @property {CoraliteFilePath & { pages: string, components: string }} path - Path information.
 * @property {string} [sourcePath] - The original source file path.
 * @property {string} [content] - The rendered HTML content.
 * @property {number} [duration] - Time taken to render in milliseconds.
 * @property {CoraliteSession} [session] - The session associated with the render.
 * @property {CoraliteCSPResult} [csp] - CSP result object.
 * @property {Array<{ dest: string, hash: string }>} [injectedAssets] - Injected assets content hashes.
 * @property {string | null} [runtimeChunk] - The runtime chunk filename associated with this page.
 * @property {string} [pageScript] - The external page script path.
 * @property {string} [pageScriptHash] - The page script content hash.
 * @property {string} [pageStyle] - The external page style path.
 * @property {string} [pageStyleHash] - The page style content hash.
 * @property {Record<string, { js: string, css: string | null }>} [componentHashes] - Hashes for components included on this page.
 * @property {'skipped' | 'failed'} [status] - Optional status if the build was skipped via ISR or failed.
 * @property {Error} [error] - Error diagnostic if rendering failed.
 * @property {Object} [route] - The route object for this page output.
 * @property {string} [cacheKey] - The incremental cache key resolved for this output.
 * @property {string} [localeChunk] - Locale config chunk referenced by this output.
 */

/**
 * @typedef {Object} CoraliteSaveResult
 * @property {string} path - The absolute path where the file was saved.
 * @property {number} duration - Time taken in milliseconds.
 */

/**
 * @callback CoraliteBuildCallback
 * @param {CoraliteBuildResult} result - The build result for a single page.
 * @returns {Promise<any>|any}
 */

/**
 * @typedef {Object} CoraliteCssImportWithAttributes
 * @property {'css'} [type] - Standard CSS module import attribute.
 * @property {string} [media] - Media attribute applied to the injected link.
 * @property {string} [nonce] - CSP nonce applied to the injected link.
 * @property {'anonymous' | 'use-credentials'} [crossorigin] - Crossorigin attribute applied to the injected link.
 * @property {string} [referrerPolicy] - Referrer policy applied to the injected link.
 * @property {string} [referrerpolicy] - Lowercase referrer policy alias applied to the injected link.
 */

/**
 * @typedef {Object} CoraliteCssImportOptions
 * @property {CoraliteCssImportWithAttributes} [with] - Import attributes for the stylesheet.
 * @property {AbortSignal} [signal] - Stops waiting without cancelling the shared stylesheet load.
 * @property {string} [media] - Media attribute applied to the injected link.
 * @property {string} [nonce] - CSP nonce applied to the injected link.
 * @property {'anonymous' | 'use-credentials'} [crossorigin] - Crossorigin attribute applied to the injected link.
 * @property {string} [referrerPolicy] - Referrer policy applied to the injected link.
 * @property {string} [referrerpolicy] - Lowercase referrer policy alias applied to the injected link.
 * @property {boolean} [force] - Bypasses cached load failures.
 */

/**
 * @typedef {Object} CoraliteCssImportResult
 * @property {any} default - The loaded CSSStyleSheet instance (or null for cross-origin sheets without CORS).
 * @property {Element} link - The injected <link rel="stylesheet"> element.
 */

/**
 * @callback CoraliteImportCSS
 * @param {string} handleOrUrl - Bundled stylesheet handle or stylesheet URL.
 * @param {CoraliteCssImportOptions} [options] - Load options and import attributes.
 * @returns {Promise<CoraliteCssImportResult>} Resolves when the stylesheet is applied, rejects on failure or abort.
 */

/**
 * Represents structured page URL, file, and meta information.
 * @typedef {Object} CoralitePage
 * @property {Object} url - URL path info.
 * @property {string} url.pathname - The URL pathname.
 * @property {string} url.dirname - The directory name of the URL.
 * @property {Object} file - Physical file path info.
 * @property {string} file.pathname - The file path name.
 * @property {string} file.dirname - The directory name of the file.
 * @property {string} file.filename - The filename.
 * @property {Object.<string, any>} meta - Extracted document metadata, with page meta defaults filling missing keys.
 * @property {Object} [route] - The route object for the page.
 */

/**
 * Context provided to page definePage({ server(ctx) }) execution.
 * Includes all registered server plugins alongside core page routing context.
 *
 * @typedef {Record<string, any> & {
 *   state: any,
 *   route: import('./globals.js').CoraliteRoute,
 *   app: CoraliteInstance,
 *   session: CoraliteSession,
 *   signal: AbortSignal,
 *   store?: any,
 *   page?: CoralitePage
 * }} CoralitePageServerContext
 */

/**
 * Context provided to page definePage({ client(ctx) }) execution.
 * Includes all registered client plugins alongside core page client context.
 *
 * @typedef {Record<string, any> & {
 *   state: any,
 *   route: import('./globals.js').CoraliteRoute,
 *   root: Element,
 *   refs: (id: string) => Element | null,
 *   signal: AbortSignal,
 *   store?: any,
 *   emit: (name: string, detail?: any, options?: any) => boolean,
 *   observe: (key: string, callback: Function) => () => void,
 *   updateComplete: Promise<boolean>
 * }} CoralitePageClientContext
 */

/**
 * Context provided to page cacheKey({ route, state }) execution.
 *
 * @typedef {Object} CoralitePageCacheKeyContext
 * @property {import('./globals.js').CoraliteRoute} route - The concrete route for this output.
 * @property {any} state - Resolved page state after server().
 */

/**
 * Options accepted by definePage.
 *
 * @typedef {Object} CoralitePageConfig
 * @property {Function} [paths] - Enumerated route paths.
 * @property {Function} [server] - Server-side page data loader.
 * @property {Function} [contentKey] - Computes the content identity of each output after server().
 * @property {Function} [cacheKey] - Deprecated alias for contentKey().
 * @property {Function} [shouldSkipRender] - Decides whether a cached output can be reused before server() runs.
 * @property {Object} [getters] - Isomorphic page getters.
 * @property {Object} [style] - Reactive page style definitions.
 * @property {Object} [provide] - W3C context providers.
 * @property {Function} [client] - Browser page lifecycle function.
 * @property {Function} [onError] - Page error boundary.
 */

/**
 * Union type representing values available for token replacement in components.
 * @typedef {Object.<string, string> & { __script__?: ScriptContent, $urlPathname?: string }} CoraliteProperties
 */

/**
 * @typedef {Object} CoraliteSession
 * @property {string} [buildId] - The unique identifier for the build process.
 * @property {AbortSignal} [signal] - Per-build cancellation signal.
 * @property {Object.<string, any>} state - Global state for the session.
 * @property {Map<string, string>} styles - Collected styles during rendering.
 * @property {Set<string>} componentTags - Set of component tags used in the page.
 * @property {Object.<string, number>} instanceCounters - Counters for generating unique IDs.
 * @property {(prefix: string) => string} generateId - Function to generate a unique ID.
 * @property {Object} scripts - Script collection.
 * @property {Object.<string, Object.<string, any>>} scripts.content - Collected scripts content.
 * @property {(id: string, item: any) => void} scripts.add - Function to add a script to the collection.
 * @property {CoraliteInjectedTagOptions[]} [_injectedTags] - Injected tag queue for current session.
 * @property {(options: CoraliteInjectedTagOptions) => void} [injectTag] - Programmatic asset/tag injection method.
 * @property {Object} source - Source context information.
 * @property {string} source.currentSourceContextId - Current source context ID.
 * @property {Object.<string, any>} source.contextInstances - Map of context instances.
 * @property {'production' | 'development' | 'testing'} [mode] - Current build mode.
 * @property {CoraliteCSPResult} [csp] - CSP result object.
 * @property {number} [_fragFast] - Counter for fast fragment op dispatches.
 * @property {number} [_fragLegacy] - Counter for legacy fallback dispatches.
 */

/**
 * @typedef {Object} CoraliteTestingPluginMock
 * @property {Object} [server] - Mock implementation of the plugin's server side.
 * @property {Object.<string, any>} [server.context] - Mock implementation of the plugin's server context.
 * @property {Object} [client] - Mock implementation of the plugin's client side.
 * @property {Object.<string, any>} [client.context] - Mock implementation of the plugin's client context.
 */

/**
 * @typedef {Object} CoraliteFixturesConfig
 * @property {string} [pages] - The path to the directory containing fixture HTML pages.
 * @property {string} [components] - The path to the directory containing fixture-only components.
 * @property {string} [prefix='/__fixtures__'] - URL route prefix for serving fixtures.
 */

/**
 * @typedef {Object} CoraliteTestingConfig
 * @property {string | CoraliteFixturesConfig} [fixtures] - Testing fixtures configuration.
 * @property {Object} [mocks] - Mock definitions.
 * @property {Object.<string, CoraliteTestingMock>} [mocks.components] - Mock definitions for components.
 * @property {Object.<string, CoraliteTestingPluginMock>} [mocks.plugins] - Mock definitions for plugins.
 */

/**
 * @typedef {Object} CoraliteTestingMock
 * @property {Function} [server] - Mock implementation of the component's server() block.
 */

/**
 * Configuration options for creating a component element.
 * @typedef {Object} ComponentElementOptions
 * @property {string} id - The unique identifier of the component to render.
 * @property {Object.<string, any>} [state={}] - Initial state or properties to pass to the component.
 * @property {CoraliteAnyNode} [element] - The original AST node representing the component in the template.
 * @property {CoralitePage} [page] - Contextual information about the page being rendered.
 * @property {CoraliteAnyNode} [root] - The root node of the current rendering context.
 * @property {string} [contextId] - A unique identifier for this specific component instance.
 * @property {number} [index] - The index of the component within its parent's children.
 * @property {CoraliteSession} [session] - The current rendering session object.
 * @property {boolean} [noHydration] - If true, hydration scripts will not be generated for this component.
 * @property {boolean} [head=true] - Whether this component is being processed as a top-level head element.
 * @property {Array<Record<string|symbol, any>>} [contextFrames] - Threaded stack of ancestor context frames for SSR.
 */

/**
 * @typedef {Object} CoraliteInstance
 * @property {CoraliteConfig} options - The configuration options for the Coralite instance.
 * @property {CoraliteCollection} pages - The collection of page documents.
 * @property {CoraliteCollection} [fixtures] - The collection of fixture page documents.
 * @property {CoraliteCollection} components - The collection of component documents.
 * @property {(pathOrOptions?: string | string[] | CoraliteBuildCallback, optionsOrCallback?: CoraliteBuildOptions | CoraliteBuildCallback, callback?: CoraliteBuildCallback) => Promise<CoraliteBuildResult[]>} build - The function that builds the project or specific pages.
 * @property {(savePath?: string | string[], saveOptions?: CoraliteBuildOptions) => Promise<CoraliteSaveResult[]>} save - The function that builds and saves the project or specific pages to disk.
 * @property {(root: CoraliteComponentRoot | CoraliteAnyNode | CoraliteAnyNode[], options?: DomSerializerOptions) => string} transform - The function that transforms an AST back into an HTML string.
 * @property {(value: string | CoraliteCollectionItem | { pathname: string, content: string, cacheKey?: string, revision?: string | number, volatile?: boolean }, buildId: string) => Promise<void>} addRenderQueue - The function that adds a page to the current render queue.
 * @property {(targetPath: string) => string[]} getPagePathsUsingCustomElement - The function that retrieves all page paths using a specific custom element.
 * @property {(options: ComponentElementOptions) => Promise<CoraliteAnyNode | CoraliteAnyNode[]>} createComponentElement - The function that creates a component element from its definition.
 * @property {(path: string) => void} trackOutputFile - Registers an output file path for the build cleanup whitelist.
 * @property {() => string[]} getTrackedOutputFiles - Retrieves all tracked output file paths.
 * @property {(context: { results?: CoraliteBuildResult[], error?: Error|null, duration?: number }) => Promise<void>} runAfterBuildHooks - Runs the onAfterBuild plugin hooks once outside a render (used by the worker pool after merging).
 * @property {(dest: string, content: string | Buffer, options?: import('node:fs').WriteFileOptions) => Promise<string>} writeFile - Writes a file to the output directory and tracks it for build cleanup.
 * @property {CoraliteOnError} [onError] - Internal or configured error/warning handler.
 * @property {(options: CoraliteStaticAsset) => Promise<string>} [registerAsset] - Copies/writes a static asset and registers optional declarative injection.
 * @property {(structural?: boolean) => Promise<void>} clearCache - Clears the internal script cache and disposes esbuild context.
 * @property {Record<string, { path: string, hashedPath: string, text: string, outputDir?: string, contents?: Uint8Array | Buffer }>} outputFiles - The record of generated output files.
 * @property {Object} _dependencyGraph - The internal dependency graph for the project.
 * @property {Record<string, Set<string>>} _dependencyGraph.pageCustomElements - The mapping of custom elements to the pages that use them.
 * @property {Record<string, string[]>} _dependencyGraph.directPageComponents - The mapping of pages to their direct custom element dependencies.
 * @property {() => void} _refreshDependencyGraph - Recomputes the recursive dependency graph.
 * @property {(pagePath: string, directComponents: string[], hadPrevious?: boolean) => void} [_updatePageDependencies] - Incrementally updates dependencies for a single page.
 * @property {() => void} _clearDependencies - The internal function to clear the dependency graph.
 * @property {(name: string, initialData: any) => Promise<any>} _triggerPluginHook - The internal function to trigger a sequential plugin hook.
 * @property {(name: string, contextData: any) => Promise<any[]>} _triggerPluginAggregateHook - The internal function to trigger an aggregated plugin hook.
 * @property {Set<string>} [_explicitPluginNames] - Internal set of plugin names explicitly registered by the user.
 * @property {Object} [source] - The framework source utilities and context.
 */

/**
 * W3C Web Components Context Protocol Context Identifier
 * @template [KeyType=unknown]
 * @template [ValueType=unknown]
 * @typedef {KeyType & { readonly __context__?: ValueType }} Context
 */

/**
 * An unknown context type identifier.
 * @typedef {Context<unknown, unknown>} UnknownContext
 */

/**
 * Extracts the value type from a context token.
 * @template {UnknownContext} T
 * @typedef {T extends Context<infer _, infer V> ? V : never} ContextType
 */

/**
 * Callback invoked when context is provided.
 * @template [T=unknown]
 * @callback ContextCallback
 * @param {T} value - The provided context value.
 * @param {(() => void)} [unsubscribe] - Optional unsubscription callback if subscribed.
 * @returns {void}
 */

export default {}
