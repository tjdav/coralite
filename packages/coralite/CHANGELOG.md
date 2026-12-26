# Changelog

## v1.9.0

> Comparing `coralite-v1.8.0` to `HEAD`

**Summary:** 7 commits

### ✨ Features

- add horizontal list layout (lists) ([a7c037c](https://github.com/tjdav/coralite/commit/a7c037cd712ff8085f6c95da427f00e6519a3828))

### 🐛 Bug Fixes

- tolerate missing components directory (server) ([067b6ba](https://github.com/tjdav/coralite/commit/067b6ba03d7c35fea317ad2eb92bd1fc54a448c1))
- defer hidden windowed scrollToKey requests (lists) ([39f5a39](https://github.com/tjdav/coralite/commit/39f5a39485c535f9f2366a3702f60d9f0795cba4))
- sync only changed public files during build (cli) ([6a5e3d1](https://github.com/tjdav/coralite/commit/6a5e3d1b2ad28687b81fb531b70465c3f80527ee))
- keep Volar.js at 2.4 (compiler) ([dec1266](https://github.com/tjdav/coralite/commit/dec12660f9e55ceb9216a932daded5fad5129020))

### 📚 Documentation

- correct getter context and client.config references (reference) ([96f8093](https://github.com/tjdav/coralite/commit/96f80937c2a3a516e204c74552146b6d4ffe29bd))
- update release changelog timeline [skip ci] (website) ([4997596](https://github.com/tjdav/coralite/commit/49975963d728964174ba603c3dfb6d293dff84d1))


## v1.8.0

> Comparing `coralite-v1.7.0` to `HEAD`

**Summary:** 8 commits, 2 pull requests

### ✨ Features

- add server.proxy development proxy support (cli) ([108ed85](https://github.com/tjdav/coralite/commit/108ed85e8723cccc155caffa2dfd089522bdbb04))

### 🐛 Bug Fixes

- invalidate incremental cache on config changes (renderer) ([0946ecd](https://github.com/tjdav/coralite/commit/0946ecde8598439fa8a57de40bc822a6c3e56251))
- create missing keys when subscribing (store) ([7e6c38c](https://github.com/tjdav/coralite/commit/7e6c38c0415bcb6f4f00639d157f367db169e564))
- remove unsafe-eval from page runtime (client) ([5396bc8](https://github.com/tjdav/coralite/commit/5396bc8819129257ba9d545a98b2f4027c3944a4))
- fail loudly when coralite.config.js cannot be evaluated (cli) ([01d5bed](https://github.com/tjdav/coralite/commit/01d5beda3606378814545dbf842dd7bfaf911c42))

### 📚 Documentation

- update release changelog timeline [skip ci] (website) ([ce68d3b](https://github.com/tjdav/coralite/commit/ce68d3be418b88aca629d94f22c4911eb08cb936))

### 🔨 Other Changes

- Merge pull request #350 from tjdav/fix/incremental-config-fingerprint ([#350](https://github.com/tjdav/coralite/pull/350)) ([6f41a43](https://github.com/tjdav/coralite/commit/6f41a43322647a0b6cfac6e069c88d5c4801149e))
- Merge pull request #347 from tjdav/feat/dev-server-proxy ([#347](https://github.com/tjdav/coralite/pull/347)) ([00e16fa](https://github.com/tjdav/coralite/commit/00e16faace413acf9ca807fe35b8d15233451a0f))

### 🔗 Pull Requests

- [#347](https://github.com/tjdav/coralite/pull/347)
- [#350](https://github.com/tjdav/coralite/pull/350)


## v1.7.0

> Comparing `coralite-v1.6.1` to `HEAD`

**Summary:** 94 commits, 11 pull requests

### ✨ Features

- flag circular getter dependencies (validator) ([99c59b8](https://github.com/tjdav/coralite/commit/99c59b8fe3881ed77a7a888480060d11d931cf89))
- seed worker builds from the previous manifest (cli) ([716c9ab](https://github.com/tjdav/coralite/commit/716c9ab8cf7e563384fffdcedea2bfbd07b0827e))
- expose --workers on the build command (cli) ([060f309](https://github.com/tjdav/coralite/commit/060f309e4e7624ee181316cd3e43e33509cf700b))
- add an opt-in worker pool for large production builds (cli) ([4d9b1a6](https://github.com/tjdav/coralite/commit/4d9b1a61f8f6998c18db5a46f2b0c9e66dad6fa5))
- merge manifests from parallel builds (renderer) ([8b3c9e1](https://github.com/tjdav/coralite/commit/8b3c9e15392ae662b7ce23f7165adff01c989254))
- add noInline mode for Manifest V3 extension pages (csp) ([6394ee4](https://github.com/tjdav/coralite/commit/6394ee4cabd737312ea357f94136fa1f4c716dff))

### 🐛 Bug Fixes

- include parent hook outputs in worker valid files (cli) ([5635e0a](https://github.com/tjdav/coralite/commit/5635e0a307063f3488b2537aca8fca435aee8125))
- scope page token markers deterministically (renderer) ([9da8d45](https://github.com/tjdav/coralite/commit/9da8d454ecf33dbc121d78f24cf0efa9f2272a1e))
- restrict worker stale-output cleanup to page outputs (cli) ([fd47671](https://github.com/tjdav/coralite/commit/fd47671fd84778a5b66a2dfc9a491d22d0384020))
- preserve storeHash when merging worker manifests (manifest) ([a33b87f](https://github.com/tjdav/coralite/commit/a33b87f78b920ae1714f1eef47e04bd6ffc7083f))
- report and latch circular getter dependencies (component) ([c2fd27a](https://github.com/tjdav/coralite/commit/c2fd27a78e824cc227baf7b1b12d909093c290e0))
- notify all-keys subscribers about keys created later (store) ([7623a52](https://github.com/tjdav/coralite/commit/7623a5253056d4c662d0c3a74a5cfe62b36a5020))
- invalidate incremental pages when store defaults change (renderer) ([4df7c29](https://github.com/tjdav/coralite/commit/4df7c298a87071a321be964d6169ee6a3781a525))
- forward preserveTestId and suppressValidationWarnings (config) ([6b2e552](https://github.com/tjdav/coralite/commit/6b2e55215898ac5de3f4e43205e7ca1927cdaa2c))
- forward store option through createCoralite and CLI (config) ([7d9a727](https://github.com/tjdav/coralite/commit/7d9a7274216a30ace60e15de5854bc13a38c7643))
- read worker manifests with the configured shard count (cli) ([2e79086](https://github.com/tjdav/coralite/commit/2e790868fb2dee356d209301c0c0e8016312e50b))
- keep skipped worker outputs in the valid file set (cli) ([120b04a](https://github.com/tjdav/coralite/commit/120b04adec3fc71cf9359717031fdf992af5c045))
- preserve the testing mocks hash when merging (manifest) ([4a749f4](https://github.com/tjdav/coralite/commit/4a749f40bbf7b94e496a963e6acb2cc0a86a524a))
- run onAfterBuild once after parallel builds (cli) ([ed58958](https://github.com/tjdav/coralite/commit/ed589589a5f33ab8f3c1bddf89e81cf067b0659a))
- harden worker partitioning and memory limits (cli) ([26c4c3f](https://github.com/tjdav/coralite/commit/26c4c3f49f713f25eadbd715d0770bf0ed174cb3))
- isolate page url per rendered output (renderer) ([9c434c2](https://github.com/tjdav/coralite/commit/9c434c2ded402f83ced45822dd0b82e5e9d0ac20))
- extract page controller before caching parsed templates (renderer) ([80441a0](https://github.com/tjdav/coralite/commit/80441a09386c2ef4124a86ff693cf73c9695085a))
- push page tasks individually instead of spreading (renderer) ([7161477](https://github.com/tjdav/coralite/commit/7161477e4e894ea8e1e6f56fcf55cd1441e884b1))
- propagate reconcile and listStrategy to the build pipeline (config) ([36e9a14](https://github.com/tjdav/coralite/commit/36e9a14d396a57add3b23bed35890f9422b850de))
- keep iterating a snapshot of the item list during render (lists) ([b01861a](https://github.com/tjdav/coralite/commit/b01861a470567d0c93d574f3c12969b436640fd4))
- use the refs accessor in the table fixture (lists) ([35ee183](https://github.com/tjdav/coralite/commit/35ee18349e3802eab122783fd18b84b496c99ca4))
- mount the table fixture and correct the virtual auto docs (lists) ([a6f7c63](https://github.com/tjdav/coralite/commit/a6f7c637b718af5f28628c3db7e8c4cfd2f25e1f))
- propagate compilerOptimizations from config to the build (compiler) ([fb1f6b9](https://github.com/tjdav/coralite/commit/fb1f6b9579a948e3c33068a7119f35d30ebfe08e))
- return written style files from buildStyles (cli) ([3727b84](https://github.com/tjdav/coralite/commit/3727b8419afef587d6bb444d149ce272ab2f99ac))
- rethrow non-parse imperative transform failures (server) ([420a2e9](https://github.com/tjdav/coralite/commit/420a2e9418ed2f7891b9ce0d0a89cdfc3d2726bc))
- handle missing script result and drop dead render state (renderer) ([640d985](https://github.com/tjdav/coralite/commit/640d985e15aaf1428e33ee64085a6609f8a8d652))
- adopt incoming outlet slots and invalidate empty slot caches (router) ([5e839d5](https://github.com/tjdav/coralite/commit/5e839d57a957c65812dc3c9b261011e14c7c29ac))
- refresh page config on navigation (router) ([9f73b21](https://github.com/tjdav/coralite/commit/9f73b21568f523abc73f8ee25456dde52ad9924a))
- cover ENOSPC handling and complete watcher ignores (cli) ([750965e](https://github.com/tjdav/coralite/commit/750965e9f96df22cb364ddaf54e6778fc39bb71c))
- initialize form internals from the effective state (component) ([350c0df](https://github.com/tjdav/coralite/commit/350c0df93c3c609b9bc13b8f81b52653f978e4de))
- keep internal state keys when merging page state (component) ([b7b24c6](https://github.com/tjdav/coralite/commit/b7b24c6ad5dfe3fc5af13caf80d34fc150c788e9))
- restore inline script hashes and import maps for externalScripts (renderer) ([51e05ee](https://github.com/tjdav/coralite/commit/51e05eef66d34ee5d6935c9d389a04f303564641))
- let explicit attributes override shared page state (component) ([7d9eb46](https://github.com/tjdav/coralite/commit/7d9eb46d8371051be489e87f32a1423384570964))
- handle ENOSPC watcher limit in dev server (cli) ([ac18d7d](https://github.com/tjdav/coralite/commit/ac18d7d493439ad258fc2de5f4fe4ef098176ab6))
- preserve live outlet slot and harden slot reconciliation (router) ([766ef30](https://github.com/tjdav/coralite/commit/766ef307481ec4e3dd89c67692dd044ee2ce9b04))

### ⚡ Performance Improvements

- measure worker builds in the build-memory suite (bench) ([a4a34e8](https://github.com/tjdav/coralite/commit/a4a34e888eb97bb44900f644432674fbced3e346))
- bound parsed-template and AST caches (renderer) ([abb1cf8](https://github.com/tjdav/coralite/commit/abb1cf85e97dd23833745c2b0102df210a1e3e13))
- expose build-memory concurrency and heap cap (bench) ([dc67d05](https://github.com/tjdav/coralite/commit/dc67d0546af73e020fd7ce414eaf1a8da8b4208d))
- add a build-memory suite with heap-capped child builds (bench) ([692e7a3](https://github.com/tjdav/coralite/commit/692e7a3ffdf11ac45da67012a57af106bd3acfd4))
- append bulk list updates instead of replacing children (lists) ([26e2a5c](https://github.com/tjdav/coralite/commit/26e2a5c5f2813a4d9a88e125a2afcebb4f543ef0))
- refresh benchmark records and record the compilerOptimizations A/B (bench) ([a2809ff](https://github.com/tjdav/coralite/commit/a2809fffb1f64ce42b60a8e6206d9bc5b6a38b3d))

### 📚 Documentation

- remove stale v1.7.0 release notes (release) ([4c23fd8](https://github.com/tjdav/coralite/commit/4c23fd85570fcf05c29f6006b0b116f691704e9f))
- record the lists-store suite output (bench) ([26d1ac5](https://github.com/tjdav/coralite/commit/26d1ac54e143e94634b1b8f6b9df20e51758a3f7))
- add coralite 1.7.0 release notes (release) ([488df21](https://github.com/tjdav/coralite/commit/488df21feaa7744cb596b0b1e59ce6ac35c2a4da))
- generalize noInline messaging beyond Manifest V3 (csp) ([292d200](https://github.com/tjdav/coralite/commit/292d20057f2e1dc1ebf55f584704322e89950844))
- update release changelog timeline [skip ci] (website) ([ac837b9](https://github.com/tjdav/coralite/commit/ac837b9508c8d2c72bdaea8adba3e5565d566ea7))

### ♻️ Code Refactoring

- type the single outlet slot resolver (router) ([31adc07](https://github.com/tjdav/coralite/commit/31adc07c83a1503e40c752267c9374af7f8b3674))
- share getter context creation across sync and async getters (component) ([e8dc5ef](https://github.com/tjdav/coralite/commit/e8dc5efa7ea58360e007afd4c9391f34562cba4a))
- share the synchronous getter computation (component) ([ec0990d](https://github.com/tjdav/coralite/commit/ec0990d07c8bda28893e8d3ba0671334036a2be6))
- share recognized export selection between evaluators (compiler) ([ec99d13](https://github.com/tjdav/coralite/commit/ec99d1330425cd117590fb51b86edec87e2d1531))
- share the evaluation context between build modes (compiler) ([23ccd1f](https://github.com/tjdav/coralite/commit/23ccd1f31a371e906fd9e0f15cf415197a98d046))
- share the server() return-shape analysis (validator) ([d9fa679](https://github.com/tjdav/coralite/commit/d9fa6793ccdc1cc5a603b1bf54bce682752e1b2c))
- share the isomorphic context proxy (renderer) ([9d8a6fe](https://github.com/tjdav/coralite/commit/9d8a6fef76344b2cebf3a055dbaa8ff3f028590d))
- share collection handler error reporting (validator) ([728b46d](https://github.com/tjdav/coralite/commit/728b46da94ab469831f60a8002d5648f3d86240b))
- share reactive error reporting and ref resolution (component) ([f276de6](https://github.com/tjdav/coralite/commit/f276de6286dbfd1a97a34da1b02a5c0ddfd85b82))
- share the customElements.define detection walk (validator) ([0e3b7f7](https://github.com/tjdav/coralite/commit/0e3b7f75565e5dc9f148a11c1b5762066b912bc0))
- reuse the shared property key helper in fixers (validator) ([11d9d39](https://github.com/tjdav/coralite/commit/11d9d3993bd13e881bd17bc6729d14f4e83d7d43))
- extract the repeated E105 attributes diagnostic (validator) ([a730c8b](https://github.com/tjdav/coralite/commit/a730c8be232c75f1ef2b464fc97c4983e2d63c21))
- share evaluation error normalization (test) ([264a337](https://github.com/tjdav/coralite/commit/264a33765d6f427956568bdc1a9c032822fdfc4b))
- dedupe dev server fixtures, styles and page-cache helpers (cli) ([994437d](https://github.com/tjdav/coralite/commit/994437d1327887e5d4f0f47e7b8da93ea8d125ca))
- share target path resolution (cli) ([49b1095](https://github.com/tjdav/coralite/commit/49b1095ae04006b58e7f3c86331b6fef5ce58e3e))
- share the HTML file walker and CSS error reporting (renderer) ([051048f](https://github.com/tjdav/coralite/commit/051048fc0d37573a613b9322887e5594a789aafa))
- dedupe event target methods and node preparation (renderer) ([6cfacc3](https://github.com/tjdav/coralite/commit/6cfacc3f8676e16307758d9a77d0c0941ad8556c))
- dedupe attribute, component, and stylesheet helpers (renderer) ([826684e](https://github.com/tjdav/coralite/commit/826684e1a66f5185df438e9e554ed605be5671ca))
- remove unused exports and empty parser handler (server) ([bb90c8f](https://github.com/tjdav/coralite/commit/bb90c8ffb44fa88ce460a655e17841699af972eb))
- remove dead branches and correct stale slot docs (component) ([b5d9114](https://github.com/tjdav/coralite/commit/b5d9114baf21dabe5a200f4b29c3a063b768e4db))
- remove unreachable P301 checks from plugin object validation (validator) ([8e7524c](https://github.com/tjdav/coralite/commit/8e7524c35a0c6ed144ae07a0d2a61ee5b5510654))
- match diagnostic error codes exactly (shared) ([74f1ab5](https://github.com/tjdav/coralite/commit/74f1ab515a051fee31e4b15cb193d5a3d12079ef))

### ✅ Tests

- cover circular getter diagnostics and latching (component) ([0e2962c](https://github.com/tjdav/coralite/commit/0e2962c4b41035bbdce239d1c96c83711b860e5b))
- exercise the packaged store runtime in the smoke test (coralite) ([1b4c5ed](https://github.com/tjdav/coralite/commit/1b4c5ed34c15050bd4b3ff21b758cb0d59f98b91))
- guard esbuild entries against runtime resolution (coralite) ([43282fd](https://github.com/tjdav/coralite/commit/43282fd450edf62c738a527b08e5a65b48c718b1))
- cover incremental worker builds (cli) ([c94dda4](https://github.com/tjdav/coralite/commit/c94dda472913cf158563906b5a6d7ab6d37ed400))
- pin multi-marker slot refresh (hydration) ([9796553](https://github.com/tjdav/coralite/commit/9796553e86034a673217509406761c4fd520cf76))
- pin store semantics and add a lists-store benchmark suite (lists) ([edd009d](https://github.com/tjdav/coralite/commit/edd009dd8a3734a22bd538173130047079d4e7ed))

### 📦 Build System

- emit the store runtime and share modules across bundles (coralite) ([477dd62](https://github.com/tjdav/coralite/commit/477dd62e96c90acbdfe3179873201bb572fc6353))

### 🔨 Other Changes

- Merge pull request #333 from tjdav/perf/build-workers-v2 ([#333](https://github.com/tjdav/coralite/pull/333)) ([f25d483](https://github.com/tjdav/coralite/commit/f25d483aa5b44e3ede0c709442c90be4424d7c3a))
- Revert "release(coralite): version 1.7.0" ([55e7c00](https://github.com/tjdav/coralite/commit/55e7c008e3f7c3a0e515e398144cd0b0c4ceb63b))
- Merge remote-tracking branch 'origin/main' into refactor/client-dedupe ([17f7b0e](https://github.com/tjdav/coralite/commit/17f7b0e1ddfad1979eb87ab88fdf5348a6afeb29))
- Merge pull request #324 from tjdav/refactor/script-pipeline-dedupe ([#324](https://github.com/tjdav/coralite/pull/324)) ([2816290](https://github.com/tjdav/coralite/commit/281629068fed470b4321e4527284aadf877a7679))
- Merge pull request #322 from tjdav/refactor/validator-dedupe ([#322](https://github.com/tjdav/coralite/pull/322)) ([fb5a0e6](https://github.com/tjdav/coralite/commit/fb5a0e643f3e10cc9deb84049d46fd5bee4501e1))
- Merge pull request #321 from tjdav/refactor/cli-dedupe ([#321](https://github.com/tjdav/coralite/pull/321)) ([61548f1](https://github.com/tjdav/coralite/commit/61548f1db1c50c12257dcf4ef05db21c54f671f5))
- Merge pull request #320 from tjdav/refactor/server-utils-dedupe ([#320](https://github.com/tjdav/coralite/pull/320)) ([1cf3051](https://github.com/tjdav/coralite/commit/1cf3051c725342d0131e73f3b860faf8e3a605b3))
- release(coralite): version 1.7.0 ([96c9f64](https://github.com/tjdav/coralite/commit/96c9f64ef553a17d9d83d725d3361e02969e6ea0))
- Merge pull request #318 from tjdav/docs/release-coralite-1-7-0 ([#318](https://github.com/tjdav/coralite/pull/318)) ([0071c0c](https://github.com/tjdav/coralite/commit/0071c0cdebac874dc8e80afe94c944e34d555038))
- Merge pull request #317 from tjdav/fix/cli-watch-hardening ([#317](https://github.com/tjdav/coralite/pull/317)) ([53a8535](https://github.com/tjdav/coralite/commit/53a85350b792440419417d8c006fa6ca092453e8))
- Merge pull request #316 from tjdav/fix/router-slot-hardening ([#316](https://github.com/tjdav/coralite/pull/316)) ([648b404](https://github.com/tjdav/coralite/commit/648b40401ed01aa6d68f4b7bb21d50e544adfb60))
- Merge pull request #315 from tjdav/fix/router-page-state-refresh ([#315](https://github.com/tjdav/coralite/pull/315)) ([ffa55bc](https://github.com/tjdav/coralite/commit/ffa55bc3653e19c050ba895ffa10d0a590a2b625))
- Merge pull request #314 from tjdav/fix/component-form-state-init ([#314](https://github.com/tjdav/coralite/pull/314)) ([ad2602b](https://github.com/tjdav/coralite/commit/ad2602b6b8b9664f8d41dcd5662197b238fdee8b))
- Merge pull request #313 from tjdav/fix/component-page-state-keys ([#313](https://github.com/tjdav/coralite/pull/313)) ([48c25de](https://github.com/tjdav/coralite/commit/48c25de9be0f05b76bea4044627ed87d0ad1b8f0))

### 🔗 Pull Requests

- [#313](https://github.com/tjdav/coralite/pull/313)
- [#314](https://github.com/tjdav/coralite/pull/314)
- [#315](https://github.com/tjdav/coralite/pull/315)
- [#316](https://github.com/tjdav/coralite/pull/316)
- [#317](https://github.com/tjdav/coralite/pull/317)
- [#318](https://github.com/tjdav/coralite/pull/318)
- [#320](https://github.com/tjdav/coralite/pull/320)
- [#321](https://github.com/tjdav/coralite/pull/321)
- [#322](https://github.com/tjdav/coralite/pull/322)
- [#324](https://github.com/tjdav/coralite/pull/324)
- [#333](https://github.com/tjdav/coralite/pull/333)


## v1.6.1

> Comparing `coralite-v1.6.0` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- clear element map when store is replaced (lists) ([78604b3](https://github.com/tjdav/coralite/commit/78604b3bfca2b508cf3b4f76e5ba6124cd496f9f))

### 📚 Documentation

- add benchmark graphics and v1.6.1 release post ([21147d2](https://github.com/tjdav/coralite/commit/21147d2699c01c28e897a0204a9eb273adc209d9))
- update release changelog timeline [skip ci] (website) ([0d0fa31](https://github.com/tjdav/coralite/commit/0d0fa31f82b0c36c72e1cf0e6508a7e9cad58809))


## v1.6.0

> Comparing `coralite-v1.5.0` to `HEAD`

**Summary:** 21 commits

### 🐛 Bug Fixes

- invalidate cached templates when page source changes (renderer) ([c4dd62e](https://github.com/tjdav/coralite/commit/c4dd62e58784ae5536f1a03c72db380ee6cbcb82))
- honor configured externalStyles in production builds (cli) ([db48c0b](https://github.com/tjdav/coralite/commit/db48c0b3703c943ea1fe6c2485bb6ba39a81a27a))
- record provenance and repair incremental edge cases (bench) ([461b074](https://github.com/tjdav/coralite/commit/461b07463fa8ec61e883f81c970e76cd58ff7ba1))
- label unchanged build units as cached (cli) ([cfb0067](https://github.com/tjdav/coralite/commit/cfb00672bbacb895e6f6d66c00d04a204bdb0fa6))
- rewrite :host pseudos inside functional pseudo-classes (compiler) ([8515ef3](https://github.com/tjdav/coralite/commit/8515ef3c5e8db5df1be5c770dedb9f1cdf60ed5b))

### ⚡ Performance Improvements

- reuse parsed page template across outputs (renderer) ([68f74d1](https://github.com/tjdav/coralite/commit/68f74d1f46c649035c952ec36e36a24412cd357f))
- reduce lists store bookkeeping (plugin) ([b7e3b2a](https://github.com/tjdav/coralite/commit/b7e3b2a39ab6a25fff6dca4401812e0a1a1f26ef))
- skip HTML processing when no rewrite is needed (client) ([2057052](https://github.com/tjdav/coralite/commit/20570522c35e8285d0961a5aad319658719bcc44))
- partition locale config into hashed chunks (plugin) ([04c15db](https://github.com/tjdav/coralite/commit/04c15dbd151a3c8bea0c258ada904add0e943d64))
- add sharded incremental manifest storage (manifest) ([92e25f0](https://github.com/tjdav/coralite/commit/92e25f0c729a80e9df9c0d687fbbbf1eec2576cf))
- skip SSR work for unchanged cached pages (renderer) ([717aa43](https://github.com/tjdav/coralite/commit/717aa43b75a0dfaa48720e58307a1b67ae88e667))
- add build performance benchmark suite (test) ([13cd3cd](https://github.com/tjdav/coralite/commit/13cd3cd4ad17e299fd924060bf640a559d45b767))

### 📚 Documentation

- clarify state dictionary invalidation (i18n) ([9cc7ef0](https://github.com/tjdav/coralite/commit/9cc7ef0180dfd6b8bab0ba362e458d0a7e9ec020))
- reposition READMEs around framework value (readme) ([57c8431](https://github.com/tjdav/coralite/commit/57c8431108d1eed537b8ac9ce136ad1af7c30907))
- consolidate the performance recommendations ([df28c0c](https://github.com/tjdav/coralite/commit/df28c0c4e587bc28dd6c469d8ba14d881da6d64d))
- document contentKey and shouldSkipRender (page) ([d05a351](https://github.com/tjdav/coralite/commit/d05a351935a2c657d292123006a93147f0c814a6))
- update release changelog timeline [skip ci] (website) ([2e43f4b](https://github.com/tjdav/coralite/commit/2e43f4bc3da90578a7697f04b122eff16e42574b))

### ♻️ Code Refactoring

- name cache hooks by purpose (renderer) ([b66ed15](https://github.com/tjdav/coralite/commit/b66ed15d5e30e0eea60add8d5f96caa7292cdcc7))

### 🔨 Other Changes

- bench: add cold build profiling script ([a5d951f](https://github.com/tjdav/coralite/commit/a5d951f2b818f45189fc1b4c544c631770ce6143))
- bench: sample cold builds repeatedly ([b8e154d](https://github.com/tjdav/coralite/commit/b8e154d970a3e463bf5a96ec49b67432907147e7))
- bench: re-measure with frozen harness and provenance ([1e4a44d](https://github.com/tjdav/coralite/commit/1e4a44d4d5db283d5102bb63e0576fa37467e684))


## v1.5.0

> Comparing `coralite-v1.4.0` to `HEAD`

**Summary:** 5 commits

### 🐛 Bug Fixes

- render dynamic routes lazily in development (cli) ([8438126](https://github.com/tjdav/coralite/commit/84381264ec6bc85ef25038030c3607b42be0994e))
- add route-aware cache keys for dynamic outputs (renderer) ([48e13e9](https://github.com/tjdav/coralite/commit/48e13e966c1a8ab557213e77f1bab719aed30d7e))

### 📚 Documentation

- align READMEs with current project state (docs) ([fd69e9e](https://github.com/tjdav/coralite/commit/fd69e9e5435ca6afe4b220528cd434853b5ac191))
- update release changelog timeline [skip ci] (website) ([ad2ec39](https://github.com/tjdav/coralite/commit/ad2ec399f74f5e75f2b17e07be58e34b08943d38))

### 🔨 Other Changes

- Merge origin/main into fix/dev-lazy-dynamic-rendering ([586997d](https://github.com/tjdav/coralite/commit/586997d79227f252c888c3505b6482da89df98de))


## v1.4.0

> Comparing `coralite-v1.3.1` to `HEAD`

**Summary:** 7 commits

### ✨ Features

- publish the diagnostic catalogue (cli) ([67234ad](https://github.com/tjdav/coralite/commit/67234ad958787da9c34e0ac9e586d80639967f68))

### 🐛 Bug Fixes

- seed required attributes during base evaluation (component) ([2cc9315](https://github.com/tjdav/coralite/commit/2cc9315a7a7b0f5a3e0efa32eac94843c01df8f1))
- drop undocumented id from the client context type (component) ([a75432c](https://github.com/tjdav/coralite/commit/a75432c84fc8db05408be342050deb59672b3339))
- apply E301 to flat exported client handlers (component) ([c5b4dac](https://github.com/tjdav/coralite/commit/c5b4dac67a966af86f41b37b2db11bb058b9f206))
- keep inline attributes working when style-src allows them (renderer) ([15a7fb1](https://github.com/tjdav/coralite/commit/15a7fb18d95d9d41dbd8e7de23c3e18a7f2e933e))
- deduplicate page state in hydration payload (hydration) ([28a15c7](https://github.com/tjdav/coralite/commit/28a15c77a9f61dd3153113b28b0cfbdcc2f9ebd5))

### ⚡ Performance Improvements

- add client payload size benchmark (hydration) ([99620b4](https://github.com/tjdav/coralite/commit/99620b411476f9f03677cfb8e8ae069beb06c70a))


## v1.3.1

> Comparing `coralite-v1.3.0` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- avoid reflecting request paths in dev asset errors (cli) ([3aced9b](https://github.com/tjdav/coralite/commit/3aced9bd20cca775dfbe721886d364f80ad3178e))
- recover stale dev assets and isolate mode state (cli) ([f13e750](https://github.com/tjdav/coralite/commit/f13e75075f418a01b3133c66de287e34cc1afc5c))

### 📚 Documentation

- update release changelog timeline [skip ci] (website) ([18fb965](https://github.com/tjdav/coralite/commit/18fb965d8e066e7f471d5d569f3cb4ebd97b9015))


## v1.3.0

> Comparing `coralite-v1.2.0` to `HEAD`

**Summary:** 29 commits, 3 pull requests

### ✨ Features

- honour coralite-ignore across the HTML pipeline (parser) ([2cdb6dc](https://github.com/tjdav/coralite/commit/2cdb6dcaa6c433fb0ff5b7e776a12a8717a4f851))
- add codeberg release support, versioned release archives, and tabbyAPI integration (cli) ([b353b14](https://github.com/tjdav/coralite/commit/b353b14ec8b408b4d3fd9a8ba17539cb67ea3d74))
- support zero-JS static components without dummy exports (compiler) ([26dbb9e](https://github.com/tjdav/coralite/commit/26dbb9efe66e5358a0882cf028fcad610ceeca13))

### 🐛 Bug Fixes

- isolate e2e servers on dedicated ports (test) ([329add2](https://github.com/tjdav/coralite/commit/329add20708a4b7e10e43fd3a2047cb25883386e))
- isolate page context per concurrent dynamic render (renderer) ([6db82e4](https://github.com/tjdav/coralite/commit/6db82e48f3e3b2691803728c478fdd695624cc79))
- dispose dev-mode esbuild context in named-exports spec to prevent suite hang (test) ([ddd7e3a](https://github.com/tjdav/coralite/commit/ddd7e3a1f523d12563466ea4a2dda13174ff59e9))
- load imperative custom elements from client contexts (plugin) ([aeb0253](https://github.com/tjdav/coralite/commit/aeb02533dcbfd1bfccc641a17db35f5ff456e36b))
- resolve cleanUrls:false nested index pages in dev server (cli) ([ac3d16c](https://github.com/tjdav/coralite/commit/ac3d16cc200a0a9e55c92d9d14636824153f1dc9))
- prefer ESM conditional exports for bare imports (compiler) ([21c131f](https://github.com/tjdav/coralite/commit/21c131f0da0669def1f5e9e6da07139e49d351f4))
- make client HTML attribute rewriting quote-aware (component) ([aab6a52](https://github.com/tjdav/coralite/commit/aab6a5208c37e4518d94402b80364d4186382915))
- anchor dynamic imports to component and page files (compiler) ([fe44885](https://github.com/tjdav/coralite/commit/fe448856f1e1ded4ee45afc2d6369f61cc5f1600))
- ignore templates and code-blocks when extracting page scripts (parser) ([74d0d89](https://github.com/tjdav/coralite/commit/74d0d897e78de85a7823c31867bbdb2ad7d67219))
- compile nested custom elements inside slotted HTML and register hydration (renderer) ([2e9de1f](https://github.com/tjdav/coralite/commit/2e9de1f5baa42c9f292d2b66abdd7ae53d541830))
- resolve changelog HTML plain text duplication and page token architecture (renderer) ([ada43cf](https://github.com/tjdav/coralite/commit/ada43cf4882c28336e8dd4a3c8436f9ecb65df0e))

### ⚡ Performance Improvements

- skip slotted CSS partitioning when unused (compiler) ([0b12512](https://github.com/tjdav/coralite/commit/0b12512767acdabde9c07515e72bf258e8e9d538))
- avoid redundant token scans (compiler) ([3c08ceb](https://github.com/tjdav/coralite/commit/3c08cebd2ac75cd4eb18b97506af783500cba912))
- reuse script AST for stylesheet extraction (compiler) ([fd51d24](https://github.com/tjdav/coralite/commit/fd51d24234e3c11eccedf70e1f10b3235906b94c))
- reuse parsing artifacts across build pipeline (compiler) ([b021368](https://github.com/tjdav/coralite/commit/b021368ad2c8ef93183150b2440d41d3f267f633))

### 📚 Documentation

- consolidate imperative component guidance (plugin) ([2bda678](https://github.com/tjdav/coralite/commit/2bda678e8c5d6b7b2fe3c913e64096c827804773))
- document imperative component dependency tracking (plugin) ([3212b25](https://github.com/tjdav/coralite/commit/3212b2523b18be16fcf5016627e99f8ecd2de9c8))
- document coralite-ignore and the literal HTML pipeline (component) ([9d1066d](https://github.com/tjdav/coralite/commit/9d1066d6bda53816d03ea4bf3ea14db0bdf15962))

### ♻️ Code Refactoring

- move regex constants to top of inject module (coralite) ([f7848e6](https://github.com/tjdav/coralite/commit/f7848e645a8d8b774f422d3b78fad887ac352c38))
- nest dynamic import runtime under coralite namespace (compiler) ([470cecf](https://github.com/tjdav/coralite/commit/470cecf4ec373d58de93ee693662d14767b98b1c))

### ✅ Tests

- cover cleanUrls nested index mapping and collisions (cli) ([b0218f6](https://github.com/tjdav/coralite/commit/b0218f6861837a845c056a5d06970345bba9f51e))
- fix stale hydration and module-resolution assertions (test) ([7bca437](https://github.com/tjdav/coralite/commit/7bca437c18f4108ca92bbf0f59fcf9a6ba40eb37))
- add e2e browser hydration tests for nested slotted custom elements (hydration) ([eddeb2c](https://github.com/tjdav/coralite/commit/eddeb2c79fababa4ecac128da8e090832a509820))

### 🔨 Other Changes

- Merge pull request #243 from tjdav/fix/p1-dev-server-cleanurls-index ([#243](https://github.com/tjdav/coralite/pull/243)) ([f26da06](https://github.com/tjdav/coralite/commit/f26da06e8d9d3f3c58de23235008a0e51812a6f2))
- Merge pull request #242 from tjdav/fix/p1-cjs-esm-conditional-imports ([#242](https://github.com/tjdav/coralite/pull/242)) ([860bd5c](https://github.com/tjdav/coralite/commit/860bd5c0c8f30fbb8a84309f4efd225acee649cf))
- Merge pull request #234 from tjdav/feat/html-document-pipeline ([#234](https://github.com/tjdav/coralite/pull/234)) ([65cc4d8](https://github.com/tjdav/coralite/commit/65cc4d833d8abc5074e09a4b78dedceb6475ca21))

### 🔗 Pull Requests

- [#234](https://github.com/tjdav/coralite/pull/234)
- [#242](https://github.com/tjdav/coralite/pull/242)
- [#243](https://github.com/tjdav/coralite/pull/243)


## v1.2.0

> Comparing `coralite-v1.1.0` to `HEAD`

**Summary:** 6 commits

### ✨ Features

- unify boolean and ARIA attribute reflection for pages ([af14067](https://github.com/tjdav/coralite/commit/af14067b769a35f61416bb17147d00d2c3934f66))
- add page composition and component reuse rules to init-agent (cli) ([65d761e](https://github.com/tjdav/coralite/commit/65d761eb18029dd45b0577713cf4106c2ed3b0e7))

### 📚 Documentation

- document window.__coralite__ runtime namespace and agent invariants (docs) ([2b63203](https://github.com/tjdav/coralite/commit/2b63203d076da6615ea6f55ac3cf1ab6371d9648))

### ♻️ Code Refactoring

- consolidate window and VM globals under __coralite__ namespace (hydration) ([976a9c6](https://github.com/tjdav/coralite/commit/976a9c60da1628e0e4b43a4c6e8c8805458aaeb4))

### 🧹 Chores

- reset 1.1.0 baseline for coordinated 1.2.0 release (release) ([3d33eb2](https://github.com/tjdav/coralite/commit/3d33eb2ce4f238a29dc0e9becbf3105acce429dc))

### 🔨 Other Changes

- release(coralite): version 1.1.1 ([572c096](https://github.com/tjdav/coralite/commit/572c096314a0abbac30096ae606bbb8dd6461d33))


## v1.1.0

> Comparing `coralite-v1.0.0` to `HEAD`

**Summary:** 27 commits, 1 pull request

### ✨ Features

- support lazy dependency stylesheets (component) ([ef783e5](https://github.com/tjdav/coralite/commit/ef783e5a901884cedd31882d9d1423d6a4911f21))
- support meta as declared page state (page) ([bfbeb31](https://github.com/tjdav/coralite/commit/bfbeb3121d76c6d5664814f181e6a284f28586b4))
- update SSR page tokens from marker map (page) ([6e19269](https://github.com/tjdav/coralite/commit/6e19269f58da3489864891d9e5fe940bde69b7b7))
- support flat named exports (page) ([779f6d9](https://github.com/tjdav/coralite/commit/779f6d9530130e1a149eea1aa6398d7f3c66aa22))
- detect Node built-in globals in client() (CORALITE-E304) (validator) ([3057815](https://github.com/tjdav/coralite/commit/30578153e527ab7142b22702c08f8ba11cb4d7a2))

### 🐛 Bug Fixes

- resolve page tokens in slotted children during SSR (renderer) ([d2141ec](https://github.com/tjdav/coralite/commit/d2141ec764ca73d5118f39b8969f5877c7a00f03))
- resolve CLI commands against source in development (cli) ([758e09d](https://github.com/tjdav/coralite/commit/758e09d85c48e494a5d7801d1184cdb77a1bdccc))
- preserve getter deps when evaluation throws (signals) ([293f4e6](https://github.com/tjdav/coralite/commit/293f4e62fbdbd8df71b0770a4fd7909c822a640d))
- re-resolve compiled binding nodes by marker (hydration) ([df356f1](https://github.com/tjdav/coralite/commit/df356f1c4c9b460d0b7acf2732244ff97bcb0d2a))
- preserve getter deps across cached reads (signals) ([5ea0d82](https://github.com/tjdav/coralite/commit/5ea0d8246ceb019c1958b3f6bdf6ff43c0dad98c))
- preserve getter deps in compiled updaters (hydration) ([6cfba66](https://github.com/tjdav/coralite/commit/6cfba66917a6aab585abe1122f7cbaaf35753871))
- resolve bindings by stable markers (hydration) ([ede9796](https://github.com/tjdav/coralite/commit/ede9796f99d5117e32b1a45fd09f04bc3d192877))
- add autoWrap and outletOnly config options (router) ([b2ec92d](https://github.com/tjdav/coralite/commit/b2ec92da444cc7387b8326facad4b52cd4a62e25))
- expose isomorphic plugins via getOwnPropertyDescriptor in context proxies (hydration) ([b88c6ce](https://github.com/tjdav/coralite/commit/b88c6ce107cc20d85c425cd099a700ab44f8e342))
- generalize Node globals handling to runtime surface & server regions (type-checker) ([eed6fc6](https://github.com/tjdav/coralite/commit/eed6fc69eb126fb8480b021b01953ebb25abf43f))
- support Node globals in paths() and server() without TS2580/TS2591 errors (type-checker) ([659e576](https://github.com/tjdav/coralite/commit/659e5767f43f24a28e6442ecadf58af72fe3da5b))
- resolve dynamic route parameters in dev and test server (cli) ([9c4177f](https://github.com/tjdav/coralite/commit/9c4177fb175a90dc798e130dea8839b026c5f78e))
- skip testing hydration check for zero-JS static components (hydration) ([63006df](https://github.com/tjdav/coralite/commit/63006df13fbcf3d895f81058cf05f2df05ebf93f))
- preserve existing window.__coralite__ properties during setup (devtools) ([e3faf1f](https://github.com/tjdav/coralite/commit/e3faf1f23c0d30f22a168d15d5f3abc0e5c0e9c6))
- retain attribute updaters by typing attributes in hydration map (compiler) ([43470d9](https://github.com/tjdav/coralite/commit/43470d943a8c4155d26fb60de555eb7f2f7efa42))

### 🎨 Styles

- add blank lines between logical code blocks (element) ([65a53cc](https://github.com/tjdav/coralite/commit/65a53cc0519a88aac56aa92d287a62611239f691))

### ♻️ Code Refactoring

- isolate page meta defaults per render (renderer) ([92e3516](https://github.com/tjdav/coralite/commit/92e3516708e5230a31d70bfb65689d935cc318de))
- extract createIsoPluginProxy for getter contexts (hydration) ([ecf199b](https://github.com/tjdav/coralite/commit/ecf199b7d5bfae648aadb48a8cc7ea2512c64271))

### ✅ Tests

- verify page meta render isolation (page) ([5568356](https://github.com/tjdav/coralite/commit/5568356462d19714450d762756422abe0003cfe9))
- assert page meta defaults in server context (page) ([1f243d4](https://github.com/tjdav/coralite/commit/1f243d435dd4176dce5ea7daeaad7da09d393a2a))
- cover compiled binding re-resolution in the browser (hydration) ([74e6b35](https://github.com/tjdav/coralite/commit/74e6b352b11a774a933df9f26b2aa849a64c8410))

### 🔨 Other Changes

- Merge pull request #207 from tjdav/docs/p3-llms-agents-router ([#207](https://github.com/tjdav/coralite/pull/207)) ([0389c56](https://github.com/tjdav/coralite/commit/0389c563406df6f9015586de4deaadde4db6873a))

### 🔗 Pull Requests

- [#207](https://github.com/tjdav/coralite/pull/207)


## v1.0.0

> Comparing `coralite-v0.47.1` to `HEAD`

**Summary:** 415 commits, 30 pull requests

### ✨ Features

- permit non-destructured context parameters in style, slots, and getters (validator) ([70300cf](https://github.com/tjdav/coralite/commit/70300cfbe16c6d903e141db293105fba3362c00f))
- add top-level context for ubiquitous component and getter access (plugin) ([90e5e9b](https://github.com/tjdav/coralite/commit/90e5e9b67922441568be0b4c43e66f7801cd3b3d))
- exclude test files from production components and document fixture conventions (config) ([0b46c12](https://github.com/tjdav/coralite/commit/0b46c1279b40b231fcf8d1dcb2979716de8a7e60))
- clarify zero-js static contracts, ban passthrough getters, and harden ast guards (component) ([c1dbec3](https://github.com/tjdav/coralite/commit/c1dbec38da48417c6e6c1c0cbca0bdb31a8664db))
- inject plugin context into page server and client handlers (plugin) ([9ed9e7d](https://github.com/tjdav/coralite/commit/9ed9e7da2a2f76e961970a7f7803e0491f70c735))
- isolate test fixtures and exclude test files from production pages (config) ([b506b38](https://github.com/tjdav/coralite/commit/b506b3863dda71d5fb8069553438b053d106bb8e))
- add multi-framework comparative benchmarking capabilities (test) ([ceacd2a](https://github.com/tjdav/coralite/commit/ceacd2a718f1464c19d74697a66fe32bf7746624))
- add named exports support and modernize documentation (component) ([a9f921f](https://github.com/tjdav/coralite/commit/a9f921f4986684d34df0c6f0a74a608252dba121))
- add external benchmark runner with js-framework-benchmark adapter (BENCH-3a) (bench) ([0e255db](https://github.com/tjdav/coralite/commit/0e255db818ce52ff1288b45317909906825f2de2))
- wrap outlet swap in startViewTransition (FEAT-VT-2) (router) ([200c4b9](https://github.com/tjdav/coralite/commit/200c4b91a00b8eee83b22aa7e991ff614f9dddce))
- encapsulate Node experimental flags in coralite CLI (cli) ([bca2333](https://github.com/tjdav/coralite/commit/bca23338522c4af0b26720c5a67d2159b913ae33))
- add group headers and sticky groups (lists) ([4cf2095](https://github.com/tjdav/coralite/commit/4cf20955ca22846ff7b7aec171dd6cb941ddb994))
- add grid, masonry, and table layouts (lists) ([46917ca](https://github.com/tjdav/coralite/commit/46917caa7a4499e348ecf6d5565795b264240ad7))
- add end anchoring, follow-on-append, scrollToKey, and infinite scroll (lists) ([a9b1712](https://github.com/tjdav/coralite/commit/a9b1712a2c61e38a5389cb2d5233aeca0d63481b))
- normalize style and script placement inside template (parser) ([203cdfa](https://github.com/tjdav/coralite/commit/203cdfaecd561329602e2bf7d4d29f0354421287))
- reject defensive guards in deterministic blocks (validator) ([6fc98cc](https://github.com/tjdav/coralite/commit/6fc98cc058bb174d4ba7b95119788aba956c2a70))
- add virtual: 'window' constant-DOM mode (lists) ([11ac54a](https://github.com/tjdav/coralite/commit/11ac54a83203edc4536476a178ae5851536a7a7d))
- add virtual: 'auto' mode via content-visibility (lists) ([a245032](https://github.com/tjdav/coralite/commit/a245032e807c96fbfcda0efdaa45557c7fa1d09c))
- add keyed store and basic bind (lists) ([623a8f0](https://github.com/tjdav/coralite/commit/623a8f07edcf4cabc803f1ec0b62ea89cd7616df))
- add global reactive store declared in config (store) ([ec31cb6](https://github.com/tjdav/coralite/commit/ec31cb6bd8cae346b12a2dab40b3c32a14b083d2))
- add global reactive store declared in config (store) ([79eafb7](https://github.com/tjdav/coralite/commit/79eafb71ddb8623cac9ef4cc59f2f1596ff3a8a8))
- add W501 for reserved tag prefixes (validator) ([ba88fc1](https://github.com/tjdav/coralite/commit/ba88fc100ba418f05910016831160f48f8f13be7))
- back component state with signals (reactivity) ([c6e530b](https://github.com/tjdav/coralite/commit/c6e530be662320df4e9b8258ea6f7bcad0a81855))
- add accessibility warnings A101-A105 (validator) ([b8b65d1](https://github.com/tjdav/coralite/commit/b8b65d1e80cd7f9f3ff0caea9af796969284607e))
- add navigating and navigated events (router) ([fee72aa](https://github.com/tjdav/coralite/commit/fee72aa86b46a6ade3aa5d4410ff2a171b9f18c7))
- add beforeEach navigation guards (router) ([f163d05](https://github.com/tjdav/coralite/commit/f163d0542fb74cf470805e28d4066f9eea13a9b0))
- implement click delegation and navigation (router) ([5ef7bac](https://github.com/tjdav/coralite/commit/5ef7bac407bb280fd787c1bf315b4a8f631fbd7d))
- expose loadComponent and upgrade primitives (runtime) ([b1562bf](https://github.com/tjdav/coralite/commit/b1562bfc7f30bc1a5f67638188f93d70effbe6ff))
- add SPA router plugin skeleton (router) ([f13a9b2](https://github.com/tjdav/coralite/commit/f13a9b296d61354909250de5129bb00980bdff68))
- merge coralite-scripts command surface into coralite (cli) ([e19eda1](https://github.com/tjdav/coralite/commit/e19eda160590884776ce9e1fff1f34539cc5dc83))
- add signal, computed, and effect primitives (signals) ([8c4b899](https://github.com/tjdav/coralite/commit/8c4b8996a120ce0cae46fa0e7c7271ff27383b49))
- row reuse for swap and remove under reconcile: minimal (runtime) ([fe427bf](https://github.com/tjdav/coralite/commit/fe427bf181c5a32f02cb5ba66867c63cd8ffde64))
- wire type-checker into coralite check (cli) ([1d9e4b5](https://github.com/tjdav/coralite/commit/1d9e4b54f40259defac719d9e6546194637c467c))
- emit nodeValue writes for text bindings (compiler) ([3c943f8](https://github.com/tjdav/coralite/commit/3c943f863fcf1df8e3c12d1d079cfb77b11a5e6c))
- add Volar-bridged type checking for .html files (type-checker) ([c67cb4b](https://github.com/tjdav/coralite/commit/c67cb4bcf6eb11b1fbffbc546e0717f95bb058f8))
- add window.__coralite_test__ browser API (testing) ([8c0109e](https://github.com/tjdav/coralite/commit/8c0109e217a386c6bee822c361215da118f9e92a))
- add per-mode CSP overrides via csp.modes (csp) ([4b5e913](https://github.com/tjdav/coralite/commit/4b5e913f1a8934dfb2191efa85fb8308e753972f))
- add loadComponent and loadPage helpers (testing) ([9610fff](https://github.com/tjdav/coralite/commit/9610fff8ae56709c92fa7a67b09c88471ed03652))
- single-pass binding resolution via emitted tree (compiler) ([b8dadbc](https://github.com/tjdav/coralite/commit/b8dadbc1f3425a7255421c461323c0668b36dbf8))
- expand coralite config schema to a superset (config) ([0b7e98f](https://github.com/tjdav/coralite/commit/0b7e98fcd0d2eb79b0b676865cc27d9b4080b74d))
- emit compiled per-token update functions (compiler) ([4a30a19](https://github.com/tjdav/coralite/commit/4a30a19f6481142f97a6cfb372284b3f2122d6a6))
- emit compiled per-token update functions (compiler) ([758cf42](https://github.com/tjdav/coralite/commit/758cf426d86bd35786afae28229c01872f73be85))
- emit direct raw state reads for token bindings (compiler) ([b7e7eae](https://github.com/tjdav/coralite/commit/b7e7eaea28a56f1c72001a39d728bf7021123d59))
- emit template cloning for repeated templates (compiler) ([4dddaff](https://github.com/tjdav/coralite/commit/4dddaff4b663fc596c51a14ee17cd90f75666bbf))
- support async getters on the client (getters) ([c931fe6](https://github.com/tjdav/coralite/commit/c931fe6e3af45fba10397690c92eccae0f684888))
- support async getters on the client (getters) ([ea41cb4](https://github.com/tjdav/coralite/commit/ea41cb418b15a3a236d96670afd78b5615006298))
- add isServer and signal to context (getters,provide) ([0bff259](https://github.com/tjdav/coralite/commit/0bff2596cdd242f2575a14d067ccbf8c1c0e0de1))
- receive unified context instead of two arguments (slots) ([f191850](https://github.com/tjdav/coralite/commit/f19185049ee80b765e24a3dd385093c0df2b1525))
- unify style block signature with context object (style) ([704e4c1](https://github.com/tjdav/coralite/commit/704e4c1cde642e558691d62ae8ea148e44b051f9))
- add E401 for HTTP-context identifiers in server() (validator) ([744b4ca](https://github.com/tjdav/coralite/commit/744b4ca3707c6939fdb0768270b293f9a8abf9bb))
- add pages/404.html convention (page) ([0333cb9](https://github.com/tjdav/coralite/commit/0333cb9f25808c6dfaad4aca16d65c86bef7b007))
- support __redirect marker for static redirects (page) ([4818150](https://github.com/tjdav/coralite/commit/48181508be5d06ea3db2238f0f0c6a10dd34f499))
- add cleanUrls option controlling output path convention (config) ([a8a6d88](https://github.com/tjdav/coralite/commit/a8a6d882daef03ffef94db72c63b0ac22f551469))
- deduplicate enumerated paths and detect conflicts (page) ([29fc9e1](https://github.com/tjdav/coralite/commit/29fc9e1688468bdfc289dbaae76d1b742d16f55c))
- support onPageSet returning additional paths (plugin) ([96eb523](https://github.com/tjdav/coralite/commit/96eb52366f549bae92000ad2d1358f8228833dee))
- render one output file per enumerated path (page) ([1758e48](https://github.com/tjdav/coralite/commit/1758e48f50c1e440c358de87df31c6bf60486231))
- build-time route matching with precedence (page) ([35fc4bb](https://github.com/tjdav/coralite/commit/35fc4bb1578d11e22f6034de5b97dd7ca558d2d1))
- aggregate page patterns into a route table (page) ([4712948](https://github.com/tjdav/coralite/commit/47129482defb4a23079d370c0e17749e0ef715a0))
- parse [...catchall] segments (page) ([a794908](https://github.com/tjdav/coralite/commit/a79490808a699feca0930dbfa6fc03b0f3483900))
- extract pattern parsing into a shared module (page) ([386c4b3](https://github.com/tjdav/coralite/commit/386c4b359711da26b7a821d6411d73487aeeb140))
- add codemod migrating bare exports to definePage (fixer) ([9f61a1e](https://github.com/tjdav/coralite/commit/9f61a1e67363c86ded14d086263714f1f1566eee))
- add E205 template token resolution pass (validator) ([cde2df9](https://github.com/tjdav/coralite/commit/cde2df98ca57acf20fc71e5f5efea974054d9109))
- extend E107 across all define* entry points (validator) ([650eeb6](https://github.com/tjdav/coralite/commit/650eeb6a88419e87dad9fe6580cadde5b02c7f95))
- expose route in client.init and Phase 1 client.context (plugin) ([bd9cfc4](https://github.com/tjdav/coralite/commit/bd9cfc44adf32aa08b1ae70363c32fdd977aec39))
- expose route in client.init and Phase 1 client.context (plugin) ([a82d947](https://github.com/tjdav/coralite/commit/a82d9472bb8ae2ad823e22a5e129bdb20b72cd63))
- expose route in component block contexts (component) ([9b25e8b](https://github.com/tjdav/coralite/commit/9b25e8b5c058fc36564b50eb0aef26607cd54a6c))
- expose route in page getters, provide, and client contexts (page) ([ae0b0a6](https://github.com/tjdav/coralite/commit/ae0b0a6557dc0d4d30f313f02599f9f9a65475e7))
- serialize page route under __route__ key (hydration) ([09a4a8c](https://github.com/tjdav/coralite/commit/09a4a8c5e0be4e8a30f6e8711ab66dcd3648bbd0))
- add onError block for build-time failures (page) ([2aadb98](https://github.com/tjdav/coralite/commit/2aadb98eab957e3cef14ec36e6a5dca0f7456e5b))
- wire getters, style, provide, and client blocks (page) ([c988c33](https://github.com/tjdav/coralite/commit/c988c33ae8fe54e1daa01008b8562c40b1a4fc4d))
- execute paths block and validate enumerated routes (page) ([6a2d748](https://github.com/tjdav/coralite/commit/6a2d74832fa8377ae4f8b3e7738708d8d433a6a2))
- add definePage skeleton and block dispatch (page) ([6789290](https://github.com/tjdav/coralite/commit/6789290024241f2006377c5aba95218494be14fc))
- store hydration data in a live window object and expose runtime hydrationStore API (hydration) ([a5d889c](https://github.com/tjdav/coralite/commit/a5d889ce0db4d1d25c83cae68264c4931c660827))
- add client.init hook and depends field (plugin) ([a7961cd](https://github.com/tjdav/coralite/commit/a7961cd36f2004b0151fb1050e342bb0d53204a1))
- accept modes field in definePlugin (plugin) ([e815f64](https://github.com/tjdav/coralite/commit/e815f64cd48174a9ecdfb9cd110c20318b01ebe9))
- serialize frozen client.config into runtime bundle (plugin) ([e4e725f](https://github.com/tjdav/coralite/commit/e4e725f14285bea07704c1328b74627d3d23b2c8))
- support late-bound config values via onBeforeBuild (plugin) ([c043e62](https://github.com/tjdav/coralite/commit/c043e621d1ea58049590375c2e955505c2aee344))
- add callable form and config value routing (plugin) ([1e4d1c4](https://github.com/tjdav/coralite/commit/1e4d1c4e4245589ffebf44724d03ff493ef3674d))
- add config schema declaration and validation (plugin) ([e3d82f6](https://github.com/tjdav/coralite/commit/e3d82f61e08536ebcd22bdda28f7059c42f0719d))
- sanitize raw template token attributes before HTML parsing ([960e702](https://github.com/tjdav/coralite/commit/960e70272d9f34afb53df29848ff9da26089e499))
- omit empty attribute bindings from DOM nodes ([9d1f633](https://github.com/tjdav/coralite/commit/9d1f6338df37c2ea7ebaa7cf1fa8d286dab3b18c))
- preserve authored data-testid verbatim and modernize E2E tests (testing) ([d45a3b9](https://github.com/tjdav/coralite/commit/d45a3b9340866690f17688f889de103de85e01fd))
- add interactive prompts and error code filtering for check and fix (cli) ([dddeade](https://github.com/tjdav/coralite/commit/dddeadef919d7355c114d4afc47fec0ac8579ca2))
- add error code and status filtering to check and fix commands (cli) ([063e032](https://github.com/tjdav/coralite/commit/063e032711a3876da5f62345627f8bc00962eed9))
- validate components by file name or directory ([7510a97](https://github.com/tjdav/coralite/commit/7510a973c8ef5180a793f27c9a82f1f573d5aaa7))
- align verification scripts & AST validator with API contracts (validator) ([a721c19](https://github.com/tjdav/coralite/commit/a721c19751835e124835f3f773ad95aca068bb14))
- SSR page-level fault isolation and component error boundaries ([bdade81](https://github.com/tjdav/coralite/commit/bdade813097eda6e425558231c2daf0c038ae3c9))
- implement updateComplete render completion contract ([db19e06](https://github.com/tjdav/coralite/commit/db19e06227d445f6462032fa9926e5214d7917cf))
- evolve Light DOM 2.0 slot layout inertia (styles) ([276720a](https://github.com/tjdav/coralite/commit/276720aa02adc18f49cd484fcf81d40ad7957b5d))
- add Form-Associated Custom Elements (FACE) support (coralite) ([3bd54b0](https://github.com/tjdav/coralite/commit/3bd54b094ba4aae0959eb5e8df8ad0c7426a659a))
- implement concurrent page rendering in build pipeline (renderer) ([10e8b52](https://github.com/tjdav/coralite/commit/10e8b52eae93d1aed557bccd951ee929cf3caed8))
- complete server-client DOM and runtime parity (server) ([0469634](https://github.com/tjdav/coralite/commit/0469634ce8732224c17fca7499e42a5bb85a4426))
- establish coralite/utils/server subpath and harden DOM prototype against pollution (utils) ([30fd614](https://github.com/tjdav/coralite/commit/30fd614100e2d558aeab2925dbca86670f1602f2))
- enrich defineComponent with JSDoc generics and harden client module bundler imports (types) ([02c0602](https://github.com/tjdav/coralite/commit/02c0602459168dfe2e3905ed5217c1b94ffadd84))
- achieve 100% W3C Context Protocol spec compliance (context) ([9d0fb67](https://github.com/tjdav/coralite/commit/9d0fb67658b7b8e63c3541a6c6aa5b98b205128f))
- restrict DOM prototype patching to dev/test modes (client-runtime) ([1d7852b](https://github.com/tjdav/coralite/commit/1d7852bf14fac1b4a8bb8e147e7b57f0461aef55))
- implement W3C Web Components Context Protocol (provide / consume) (core) ([7aaf297](https://github.com/tjdav/coralite/commit/7aaf2972a6b9b6994afe27b9c6ed1f3e68d23ddb))
- add slots helper to client() and getters context ([ab75d0e](https://github.com/tjdav/coralite/commit/ab75d0e9592ddf7896ce3f4bf80534c8325b08d6))
- expand getters context to include root and refs ([d67faec](https://github.com/tjdav/coralite/commit/d67faecd0287a45969d340a4bdb1e74f599433f6))
- implement hybrid attribute reflection strategy and host property accessors (core) ([ba232db](https://github.com/tjdav/coralite/commit/ba232db53a0d4eb50ef6263844d66a7579b44393))
- extend native HTML boolean attributes (43 total) & aria-* auto-remove in templates ([2a3036e](https://github.com/tjdav/coralite/commit/2a3036e2af054d7e83c3edeb03420e1532445df7))
- Improve DOM reactivity and ref handling in Coralite ([d5e7bea](https://github.com/tjdav/coralite/commit/d5e7bea143a544bcab470a7d3cb06f3eaf0e8a96))
- enhance statistical power and suite merging (benchmarks) ([4a35f11](https://github.com/tjdav/coralite/commit/4a35f111bdaeb9229548d5b7437628ce260c03a6))
- dual-scope partitioning for slotted content styling (style) ([ff02fbb](https://github.com/tjdav/coralite/commit/ff02fbb5c9c1fdec54e77b01226210c7977cf085))
- implement Fragment-Op Renderer fast path for SSR ([5457a49](https://github.com/tjdav/coralite/commit/5457a49e67ec07bbcc503f3b722d68c304e5d721))
- harden getAST caching, JSDoc contract and clearASTCache utility ([3640b2f](https://github.com/tjdav/coralite/commit/3640b2fc9eaf208f7b0e29e68819fcb03b8c53f2))
- Implement conditional imports for development/production build paths (coralite) ([f354c88](https://github.com/tjdav/coralite/commit/f354c88425d04e0812e68c440ae3d41a2e18f1ba))
- add dedicated publish tool and simplify CI workflows (release) ([6e316e4](https://github.com/tjdav/coralite/commit/6e316e4599dea3cafac354fea32d66f7f525be50))
- add inert containers, slot transformations, and CLI config support (validator) ([a2c7c93](https://github.com/tjdav/coralite/commit/a2c7c9321a7d82c8e2408976df62714232dc6dd2))
- update CLI options, branch policies & RC workflow (coralite-release) ([b49842b](https://github.com/tjdav/coralite/commit/b49842baf62e0f97f6b5eeef77e108bf27be7f40))
- integrate semver engine, smart rc alias, and stable tag baseline resolution (release) ([c6a9801](https://github.com/tjdav/coralite/commit/c6a98010fc56717916014a1c182790a1c1c25677))
- enforce onError as strict function and clean up warning prefixes ([de95da6](https://github.com/tjdav/coralite/commit/de95da69f8f2f00ea1d7c40ffc548cd9418cb815))
- Improve validation logic, type safety, and CLI contracts (coralite) ([1df611c](https://github.com/tjdav/coralite/commit/1df611c0a20d8036432812f4d0a272333dc0cb14))
- Improve CSS handling resilience and atomic style evaluation ([6ed25d9](https://github.com/tjdav/coralite/commit/6ed25d99f043144455a17eeaa1428f9182ae8328))
- integrate check and fix subcommands (coralite-scripts) ([7efba81](https://github.com/tjdav/coralite/commit/7efba816dd320982421a01f29519f0b975a44c39))
- Unify error and diagnostic routing across components (coralite) ([4291017](https://github.com/tjdav/coralite/commit/42910179fe559e5cc3cd95c9b8768adc3c6320ca))
- implement CORALITE-E105 diagnostic, errors coverage, and website component modernization ([a313bf7](https://github.com/tjdav/coralite/commit/a313bf756cc2611810d8f083cb01b331f037eecb))
- make state.errors deeply reactive via nested proxy ([f5cbda7](https://github.com/tjdav/coralite/commit/f5cbda79edb8255bcf7c1af205b28770e39cb0f6))
- add automated regression checking and fast CI runner (benchmarks) ([3c5059e](https://github.com/tjdav/coralite/commit/3c5059ed32f5d9f19595b4c33d8b9264349ae1a0))
- implement AST ref determinism verification (CORALITE-W204) ([2125c86](https://github.com/tjdav/coralite/commit/2125c8691e7104de9ba2991561028f2d0e0a68fd))
- add Suite 5 stress-lifecycle benchmark suite (bench) ([2418247](https://github.com/tjdav/coralite/commit/241824760eaddbf7bb212a2eb2f3f826f0b29195))
- add Svelte 5, Suite 5 stress workloads, and CI regression gates (benchmarks) ([a3cf883](https://github.com/tjdav/coralite/commit/a3cf883c7a91df100e4196d57c9308a31d500508))
- add check, fix, and init-agent commands (cli) ([0837e6d](https://github.com/tjdav/coralite/commit/0837e6d15ddeed811dc47e3c1aba7a91730d9bbe))
- implement static page validator for component schemas and encapsulation ([0617491](https://github.com/tjdav/coralite/commit/061749146b5bfa074ee409f42eeea90c469a227f))
- implement SSR throughput suite and port internal engine micro-benchmarks to mitata (benchmarks) ([4c386e0](https://github.com/tjdav/coralite/commit/4c386e023fc4c458b5add9b80fa4bb1ff5575732))
- standardize CORALITE-P diagnostic codes and add plugin-fixer AST engine (plugin-validator) ([06918a4](https://github.com/tjdav/coralite/commit/06918a4ae1ddbf68cb03645f89f404bf39a5e8e5))
- implement bundle size & client hydration benchmark suite (benchmarks) ([b1dd00c](https://github.com/tjdav/coralite/commit/b1dd00cc2606d522fbda18a1a27048729e071ad3))
- add 1k and 10k row DOM reactivity benchmark suite (benchmarks) ([5c208b6](https://github.com/tjdav/coralite/commit/5c208b64867705b10e281b9f333ec823ed08d4a6))
- update JSDoc type contracts and fix action tests (diagnostics) ([957ad8a](https://github.com/tjdav/coralite/commit/957ad8a364421df619d86ac8e26f4a843df461f8))
- set up foundation for benchmark suite (benchmarks) ([540aaca](https://github.com/tjdav/coralite/commit/540aaca5e99b5a14d0b1a9e1441cc3782db841b2))
- preserve shared top-level imports and bound template fixes (component-fixer) ([b56ce6b](https://github.com/tjdav/coralite/commit/b56ce6b7c6a9ad173800ab2a58fdc88257d67cf9))
- enhance component validator diagnostics and import tracking (coralite) ([c12cb4b](https://github.com/tjdav/coralite/commit/c12cb4b49503bde74838fa6b840078b5997a8df2))
- implement JSDoc type contracts and diagnostic formatters (diagnostics) ([5eccc4d](https://github.com/tjdav/coralite/commit/5eccc4dfa8ed7f82dae1cf6672385f13dcd0c4b5))
- add safe AST component-fixer engine and CLI --fix flags (component-validator) ([86aaadf](https://github.com/tjdav/coralite/commit/86aaadff66876544988813a0e6569fbfa441bb44))
- enhance component validator static AST analysis (coralite) ([d3e0e9a](https://github.com/tjdav/coralite/commit/d3e0e9a078dde62eb7b888a51ca66ecd88518171))
- add deep static AST diagnostics and defensive getters (validator) ([19667da](https://github.com/tjdav/coralite/commit/19667daa58da1a4d211ef32d89719f830ccdf35f))
- add JSDoc typedefs and diagnostics report formatter (diagnostics) ([0cc0ece](https://github.com/tjdav/coralite/commit/0cc0ece19dbec680d10d1b226732039fc7631ef5))
- make state.errors reactive and update component validator ([34c8451](https://github.com/tjdav/coralite/commit/34c845108910c6e29397e42c5a5492b18286d047))
- implement graceful attribute validation (state.errors & error_* tokens) ([eb03aaf](https://github.com/tjdav/coralite/commit/eb03aaf9a07d5ae8fa75347d0183d43a186340df))
- add scoped CSS component fixtures and harness page ([a6b9951](https://github.com/tjdav/coralite/commit/a6b9951f2052fef391f09d59daf8eeff8cdf0dfd))
- add native @scope donut boundary generation (style) ([4775bc3](https://github.com/tjdav/coralite/commit/4775bc34e80f423d584fb0b24d1e0c9725e36cfb))
- add modern selector primitives to component CSS (style) ([8200bc8](https://github.com/tjdav/coralite/commit/8200bc84297b7b2a060ac22252edeb8f1604267e))
- tame scoped CSS specificity with :where() and @layer components (css) ([589a65c](https://github.com/tjdav/coralite/commit/589a65cc1619e927746493ecb9371af9e9f95dcb))
- attribute validation and reactive proxy features (coralite) ([f8371f9](https://github.com/tjdav/coralite/commit/f8371f9eab164fc9dfa9e5dfd71b911ae476f42c))
- implement :host and :host-context() selector transforms (style) ([b855915](https://github.com/tjdav/coralite/commit/b85591526d3bc791eda01136cec579b456607723))
- custom element tag-based style scoping (styling) ([0c1a9b3](https://github.com/tjdav/coralite/commit/0c1a9b3929eb697888f2394b730e1418b894f3d2))
- add native reactive style block to component definitions ([e285b5d](https://github.com/tjdav/coralite/commit/e285b5d2e99b9c815d42f9dab07f3016584e1c76))
- component attribute pipeline, emit helper, and DOM attribute filtering ([7514cbb](https://github.com/tjdav/coralite/commit/7514cbba0c5ea99bcfb8545bc058e7682a38c3e8))
- implement custom synchronous attribute validate feature ([f895df6](https://github.com/tjdav/coralite/commit/f895df60975694e4f82527026108e4dd889d0fec))
- add synchronous transform pipeline for component attributes (attributes) ([5cfeca3](https://github.com/tjdav/coralite/commit/5cfeca380ac1c8538d7b3803408a2724cdcafa22))
- add required component attribute validation (attributes) ([f756128](https://github.com/tjdav/coralite/commit/f756128ebc7b53debf3d31a01f34dd9105cc28c2))
- add built-in emit helper to component script context ([6e490fd](https://github.com/tjdav/coralite/commit/6e490fd7eb9513eb8fbadb8c7396fe83ca2ee5c1))
- add component attribute values validation (coralite) ([0919c9b](https://github.com/tjdav/coralite/commit/0919c9b611eb2b238be73cd67e9908a1217de57d))

### 🐛 Bug Fixes

- fix isomorphic plugin context initialization and globalContext ordering (compiler) ([21a0103](https://github.com/tjdav/coralite/commit/21a0103cbee56899e4134b34c19139a028276a9c))
- update e105 diagnostic assertion and release npm token resolution (test) ([ade93f7](https://github.com/tjdav/coralite/commit/ade93f7daf907ee756f79a51ba240e69955b85cc))
- preserve skipped pages during incremental build cleanup (cli) ([55e79ee](https://github.com/tjdav/coralite/commit/55e79ee6bc4f4aaf4d717c0552182725fd2c7a58))
- tighten AST node type guards to prevent state collision (types) ([5707d7e](https://github.com/tjdav/coralite/commit/5707d7e0ccfd7267ac7242894dcf8d1bce7da93f))
- generalize virtual and plugin component resolution (validator) ([fab98a0](https://github.com/tjdav/coralite/commit/fab98a0d9a055886ae50ccd53969a26173df3d76))
- skip missing public dir, recognize router-outlet, and add pack smoke test (cli) ([310133a](https://github.com/tjdav/coralite/commit/310133a6319880ca2735e1b69bc39a4c9d521850))
- support remote URL imports natively without TS2307 errors (type-checker) ([ee4a9b6](https://github.com/tjdav/coralite/commit/ee4a9b61fc25a22a713d029f98558c73a7195c31))
- resolve slot-indexed bindings in single-pass traversal and element path (E2E-16) (component) ([3accb70](https://github.com/tjdav/coralite/commit/3accb708ea1abd4048614bb2a6b82d797c35d33d))
- ref resolution across foreign custom element boundaries (E2E-15) (client) ([d66a9ce](https://github.com/tjdav/coralite/commit/d66a9ceb6d3eb6a81f96f96362275de57b387bc7))
- resolve lifecycle.rendered from compiled updater path (E2E-17) (client) ([4af349c](https://github.com/tjdav/coralite/commit/4af349caa55f904a097556aba734778cec2d3568))
- run updaters on initial render pass for imperative components (client) ([e34bb4f](https://github.com/tjdav/coralite/commit/e34bb4ff2c3be02b1c60b72f2159fc68bd77ad5e))
- await transition.updateCallbackDone instead of transition.finished (router) ([f5529cc](https://github.com/tjdav/coralite/commit/f5529ccafa97a47b22838b803d3f1729f5cbb8c2))
- add baseURL to lists-app fixture build config (E2E-10) (tests) ([963e1fa](https://github.com/tjdav/coralite/commit/963e1faf081bb4f511a3985478ebadd4f10a8855))
- testing-mode .ready property (E2E-6) (client) ([c2a90fa](https://github.com/tjdav/coralite/commit/c2a90fa61772ea9c8592e44a5307a69aaaa7211f))
- remove defensive window checks in client context (router) ([5ac4062](https://github.com/tjdav/coralite/commit/5ac4062e17b6edb6aa60403b01c2a73a537e28e2))
- move performSwap inside client.init — fix serialization (E2E-7) (router) ([d10dc85](https://github.com/tjdav/coralite/commit/d10dc851b97c473eaadc3a6715c2868373b09292))
- navigate() pipeline — VT gate + outlet swap (E2E-5) (router) ([62ca789](https://github.com/tjdav/coralite/commit/62ca78984f44a69ada680d337d8362d93ef38f89))
- inject plugin contexts into setupPageRuntime (E2E-4) (client) ([6dea371](https://github.com/tjdav/coralite/commit/6dea371cebb1e01736972c43410419fb639e2de2))
- move hydration data assignment before async runtime imports (client) ([adbe35c](https://github.com/tjdav/coralite/commit/adbe35c5c0c64b63dbfe8e0f0970493ad25b3ae0))
- delete duplicate fixture files and remove build collision error swallow (tests) ([da8fcec](https://github.com/tjdav/coralite/commit/da8fcec8de22d4002962a5d12b5edbad97127e64))
- inline outlet as virtual component — eliminate ENOENT (REL-001a) (router) ([ef780a4](https://github.com/tjdav/coralite/commit/ef780a449eff9caeb86a2474756240fcc92afdee))
- block mutations during cascade breaker latch (FIX-D1d) (client) ([6feb5bb](https://github.com/tjdav/coralite/commit/6feb5bb106f064584f9e0923f33c7f665549cc42))
- prefer call-time name override in configured instance (FIX-D8c) (plugin) ([1ebbcb0](https://github.com/tjdav/coralite/commit/1ebbcb07ac09275618e187a95c40b4edd65fb0c1))
- Tier 1 errors cycle + Tier 2 breaker latch (FIX-D1c) (client) ([60e19c9](https://github.com/tjdav/coralite/commit/60e19c99fd96dcf8c6ba93f154346c3f554b22ba))
- emit CORALITE-W501 for reserved prefixes (FIX-D5) (validator) ([030ead6](https://github.com/tjdav/coralite/commit/030ead6d29acd627380d324d172857d2c67eaeb9))
- sync getters see resolved async getter values on client (FIX-D2) (client) ([9b9565c](https://github.com/tjdav/coralite/commit/9b9565c7479d5de74d3d53f0f87b9bd8ef3e1a5e))
- break mutual-observer microtask recursion in watchdog (FIX-D1b) (client) ([991a23c](https://github.com/tjdav/coralite/commit/991a23c31c53e29234239a4fd947fba5e092db3c))
- preserve explicit server.name in configured instances (FIX-D4) (plugin) ([df4f3bf](https://github.com/tjdav/coralite/commit/df4f3bf52fa097d8da4e0325d88918a9fde441ce))
- invalidate getter cache on slot reattachment (FIX-D3) (client) ([a292158](https://github.com/tjdav/coralite/commit/a2921583943b4a58f2354b33d08ef85a2bcba2e6))
- gate reactive loop watchdog unlatch on macrotask boundary (FIX-D1) (client) ([7a806a0](https://github.com/tjdav/coralite/commit/7a806a0c3d71f2cf0fcafaf99c0235ed0cba47b2))
- resolve computed slots during SSR and log active route hits in dev server (renderer) ([95e747c](https://github.com/tjdav/coralite/commit/95e747ce39ce01c6858eeab972d519029223e902))
- VT fallback, abort-safe swap, router-events timing (FEAT-VT-3) (router) ([cc99a2d](https://github.com/tjdav/coralite/commit/cc99a2d3ac652bebeae615afdd2f56c48b65a4a2))
- resolve type errors and remove coralite-scripts references (cli) ([2a5ba7a](https://github.com/tjdav/coralite/commit/2a5ba7a1686f5e856f3524daa4c41992736e64fd))
- correct adjacent-swap DOM ordering (FIX-C1) (observer-record) ([febf986](https://github.com/tjdav/coralite/commit/febf986e2b822214b8add7567187374159d66512))
- plumb viewTransitions config to client runtime (FIX-VT-1) (router) ([810a099](https://github.com/tjdav/coralite/commit/810a099b12a235e37e56db7669b5420886a95b44))
- enforce lib/client ↛ lib/server boundary (eslint) ([b07bbae](https://github.com/tjdav/coralite/commit/b07bbae9de41995d149eeade9738bf1d62ad5dde))
- resolve final release gate blockers for rc.6 ([78b34cd](https://github.com/tjdav/coralite/commit/78b34cd8e566e366e7f2c4c8b95744ef43aac6a5))
- resolve internal subdirectory import paths (server) ([add6012](https://github.com/tjdav/coralite/commit/add6012a93ad4bd7d60ee088684441f35df599b1))
- resolve entry point and structural import paths (server) ([46081c5](https://github.com/tjdav/coralite/commit/46081c5ff08b74780b43166bdc25e373ba3d790b))
- resolve core framework bugs found during E2E testing (core) ([c20dc81](https://github.com/tjdav/coralite/commit/c20dc8114a99c84cac55191c211eec1a50eaa4f2))
- rewrite lists plugin and auto-register core plugins (plugins) ([de42634](https://github.com/tjdav/coralite/commit/de426346db67ef173308bce0e8ea7870b333515c))
- repair website build, migrate to coralite CLI, and fix display code ([99e5496](https://github.com/tjdav/coralite/commit/99e5496e1599d0cf254ec9950a09befc0589ed65))
- make subscriber notification re-entrant safe (signals) ([9955c59](https://github.com/tjdav/coralite/commit/9955c59799fb67a9f40ef24a97cee80ff433e3ce))
- resolve fixture paths from file location not cwd (test) ([3be74be](https://github.com/tjdav/coralite/commit/3be74beae59c6d0642b1a4fdf1399e8dd2ee0d8f))
- update string-based path references after library restructure (build) ([b69a0eb](https://github.com/tjdav/coralite/commit/b69a0ebdc7dc42d6fd717ef9f3a33992a7f97055))
- allow positional traversal fallback for foreign element boundaries in getNodeByPath (coralite-element) ([7a34079](https://github.com/tjdav/coralite/commit/7a34079ec119db8705576c86034b7a2bda5dfb50))
- prevent performance degradation during bulk element creation (coralite) ([557649e](https://github.com/tjdav/coralite/commit/557649e71bdfe8d938d3d2010dcb82daff2aacab))
- identify component boundaries via data-cid in getNodeByPath (runtime) ([03b1d0b](https://github.com/tjdav/coralite/commit/03b1d0b4c149bc6b2f5fef0c09f2787fb201d2b8))
- resolve nested slotted component binding paths in getNodeByPath (coralite) ([5ed78ea](https://github.com/tjdav/coralite/commit/5ed78ea05227328c89c23d96451375ad3f009f9f))
- resolve nested slotted component binding paths in getNodeByPath (coralite) ([b7a0e45](https://github.com/tjdav/coralite/commit/b7a0e4587ddf88ce399f5e9bf219842560124de2))
- boolean custom attributes receive boolean binding semantics ([0f140f3](https://github.com/tjdav/coralite/commit/0f140f3593f0e37bbab8084dcb8d4509feda600c))
- stop DOM-node assertion OOM loop and bound the unit runner (tests) ([bdcb7b7](https://github.com/tjdav/coralite/commit/bdcb7b727260bf17524ba4ca387847282e30511c))
- store live node references in computed slot _originalNodes (element) ([cd88f58](https://github.com/tjdav/coralite/commit/cd88f584be8ea4170c100fa6d9003b805106e6e6))
- validate and invalidate stale own-slot cache in _getOwnSlots() ([2926bc5](https://github.com/tjdav/coralite/commit/2926bc5e187ee880119f6c53f69ceab424a247bc))
- support dynamic import attributes in module linker and silence esbuild warning (compiler) ([3ed7cd3](https://github.com/tjdav/coralite/commit/3ed7cd304fc122bd4b4a0d0390af7d569ba11991))
- component discovery in coralite validator ([66f7744](https://github.com/tjdav/coralite/commit/66f77441618d42616ba3f3509961b2831a633363))
- prevent template literals from bypassing ref selector fallback (validator) ([9d3e562](https://github.com/tjdav/coralite/commit/9d3e562e71f62256fbbe70486a878208d5061446))
- resolve CORALITE-W401 & CORALITE-W402 fixable discrepancy in component fixer ([f00b9d6](https://github.com/tjdav/coralite/commit/f00b9d6acaece3e6addaecbb65b7f8faa9a9a59f))
- dynamic key observation, and slot reconciliation (core) ([0740b4f](https://github.com/tjdav/coralite/commit/0740b4fe9b14858e188c7a32e36ff2c363b630c3))
- map virtual modules to physical source files in esbuild error reporting (script-manager) ([c766a27](https://github.com/tjdav/coralite/commit/c766a27bff593c995f42714df667de6598e6156b))
- calibrate benchmark harness integrity and regression gate (benchmarks) ([1167bd7](https://github.com/tjdav/coralite/commit/1167bd720355104f2b6cf24ff402ac3ce0a84d91))
- prevent unbounded heap accumulation in outputFiles and SRI cache (renderer) ([90b8d64](https://github.com/tjdav/coralite/commit/90b8d6496eff592a00eddfb63b249edf2de6f139))
- fix reconnection slot observers & reparenting lifecycle (coralite-element) ([069c5d7](https://github.com/tjdav/coralite/commit/069c5d739b08800876197a8e68c5d86f6540442a))
- emit type declarations for coralite/utils/client subpath (coralite) ([f8724fa](https://github.com/tjdav/coralite/commit/f8724faa150fd854525f0029a67d9f4417628bb2))
- harden server-client DOM parity and environment contracts (dom) ([1be3e6d](https://github.com/tjdav/coralite/commit/1be3e6d4f7935126a65f0dc4ceeea8a7ccebae87))
- eliminate client double-transformation on computed slot hydration (slots) ([d03b7a5](https://github.com/tjdav/coralite/commit/d03b7a5ee641a9bcda8fa3fcad14468d2d1052b5))
- harden observer reactivity loop protection (runtime) ([1e7c9da](https://github.com/tjdav/coralite/commit/1e7c9da553286be45162cf3903c6da90f6022590))
- eliminate dead async getter dependency tracking in _createReactiveProxy and ObserverRecord (coralite) ([09d0df9](https://github.com/tjdav/coralite/commit/09d0df952110af1a6012135f4a5ed8406cdf89a0))
- decouple shared render version locks (coralite-element) ([573bdd5](https://github.com/tjdav/coralite/commit/573bdd5b6351b4a4d7973853b8b7c6a5873b00fe))
- preserve and format core ARIA state attributes (aria) ([0ef6720](https://github.com/tjdav/coralite/commit/0ef6720e2b7185443415504bf09c76475eee8524))
- fix npmjs authentication and package publishing (release) ([e9db57a](https://github.com/tjdav/coralite/commit/e9db57a6e7fcd8c35f5cfca2fa57d7ed1670260d))
- replace polynomial regex with linear template block scanner (component-fixer) ([06802bd](https://github.com/tjdav/coralite/commit/06802bd36f2bb2d1a4f48d8489fbccf7ec1342ab))
- replace polynomial regex with AST-based import analysis (plugin-fixer) ([658cc75](https://github.com/tjdav/coralite/commit/658cc754054c3cadb7afc49f18f7e0f76887c890))
- fix polynomial ReDoS in E201 diagnostic parsing (component-fixer) ([f33efb4](https://github.com/tjdav/coralite/commit/f33efb40f29c18e64c48e6efdaab91a69e4288bf))
- fix polynomial ReDoS in HTML comment stripping (page-validator) ([bee1823](https://github.com/tjdav/coralite/commit/bee18237838b9b9c760f06f144847e8169915b6c))
- fix polynomial ReDoS in style comment stripping (component-validator) ([fd5d19d](https://github.com/tjdav/coralite/commit/fd5d19dcf7f7af3080edb047b853e70e82541990))
- XSS in error overlay and improve WCAG AA contrast ([c937d35](https://github.com/tjdav/coralite/commit/c937d35899f883c7fc9b98d7a270877eb446e533))
- resolve dom-reactivity benchmark crash, harden harness, and update baselines (benchmarks) ([f321945](https://github.com/tjdav/coralite/commit/f321945206811308040df5cb6c4bd79ad56c269b))
- strip test attributes in production and streamline create-coralite e2e (testing) ([618c55f](https://github.com/tjdav/coralite/commit/618c55fca54c097f8b21b697042a4005a25e781d))
- handle non-array plugins configuration across monorepo ([287e8f1](https://github.com/tjdav/coralite/commit/287e8f16359d57efbae3e4dfc422570195e2e28a))
- track inlined component styles via Set registry (runtime) ([2436b07](https://github.com/tjdav/coralite/commit/2436b072888d459f8dda0cfd09170bb1526bd836))
- update @scope donut boundary to :scope [data-cid] (coralite) ([e9a1c1c](https://github.com/tjdav/coralite/commit/e9a1c1c6d54ada63a260314ca5ea6bb6a8345c80))
- Refactor publishing workflows for npm and Codeberg (ci) ([120bdb2](https://github.com/tjdav/coralite/commit/120bdb2dc77b05e85e33ae80dae1ef92eb65e6bc))
- remove unreferenced attribute declaration and verify configuration forwarding (website) ([1588870](https://github.com/tjdav/coralite/commit/1588870afd7faf3c1946d39649ed968acd3611fb))
- suppress W401 for getter dependencies & observer properties with exact coordinates (coralite) ([be97752](https://github.com/tjdav/coralite/commit/be97752990ab093e891e6424ee64e0ff5a3d1636))
- fix CORALITE-W402 false positives via precision ref selectors (component-validator) ([074a3c9](https://github.com/tjdav/coralite/commit/074a3c9d98d1bf3debf93eb83a81c4c5419fa3db))
- HTML component script line offsets and template ref lookup accuracy ([a9e229a](https://github.com/tjdav/coralite/commit/a9e229a489d151f7bb8cbd2810c7f97b6f4d4319))
- page reporting, cli formatting & domain validation schemas ([4e89412](https://github.com/tjdav/coralite/commit/4e894125cefbc503b24c9de0dc25d9955b6df673))
- guard path resolution against non-string config props (coralite-scripts) ([1c91829](https://github.com/tjdav/coralite/commit/1c91829f3c7233751828474b9de69a24974502d9))
- harden component attribute pipeline and transform semantics (coralite) ([b4ad1a4](https://github.com/tjdav/coralite/commit/b4ad1a43a3160bc9c2a7ef54b6fc896ac41fbe48))
- resolvePath fallback and plugin fixableCount calculation (cli) ([df18adb](https://github.com/tjdav/coralite/commit/df18adb75a360cd438032fbb10b7e1806988bc27))
- benchmark suite accuracy, security, and CLI validation ([6105733](https://github.com/tjdav/coralite/commit/610573347d849208127e2acd99501a7cfdc5109f))
- SSR validation warning refinements ([99df35a](https://github.com/tjdav/coralite/commit/99df35ac898540c786d34e732fb7cbb47f580242))
- SSR validation error leakage across client component instances ([3ceda31](https://github.com/tjdav/coralite/commit/3ceda317d30e4615da94d0696e3b7dee6fbd3093))
- imperative boundary, late :host ordering, and stylesheet assembly ([0cf5049](https://github.com/tjdav/coralite/commit/0cf5049a3d0ce3edae57dad97d3b986bb8a550da))
- consolidate c-token styles and remove display: contents (style) ([75a96f6](https://github.com/tjdav/coralite/commit/75a96f635782908be1f852c90c58f84837536b5f))
- CSS scoping engine (:host unwrapping & descendant scoping) ([ae2a3f5](https://github.com/tjdav/coralite/commit/ae2a3f5ea9bb2fcdb12f03abe05957b69d152e5e))

### ⚡ Performance Improvements

- optimize SSR build pipeline, route matching, and internal hotpaths (renderer) ([4148576](https://github.com/tjdav/coralite/commit/41485763c4e1bc157d4051d600fa78547fbd5a23))
- conditionally wrap pages in router-outlet (PERF-02b) (router) ([4880240](https://github.com/tjdav/coralite/commit/4880240e136348b179800677a927b6b13c2d148f))
- track explicitly-registered vs auto-core plugins (PERF-02a) (plugins) ([2055a02](https://github.com/tjdav/coralite/commit/2055a022658eba7b08149cdd3bd1c9630271e132))
- batch store notifications for faster bulk updates (lists) ([1a2e639](https://github.com/tjdav/coralite/commit/1a2e6398a3e2cd069e77347e587f7d4f96201cb7))
- optimize setItem and deleteItem performance (collection) ([5f0ecb2](https://github.com/tjdav/coralite/commit/5f0ecb24b1ff1cdecf5d98cec7f0590c3af4dc7c))
- replace per-render and per-slot Symbol versions with integer counters (runtime) ([92d6e82](https://github.com/tjdav/coralite/commit/92d6e82698eab32d99e5a39026556d86c553fb85))
- memoize kebabToCamel and camelToKebab string conversions ([9d1f57d](https://github.com/tjdav/coralite/commit/9d1f57d1817419d9b6f63717fd1b0466e38644a7))
- eliminate per-evaluation slots proxy and getter context allocations ([9f2c144](https://github.com/tjdav/coralite/commit/9f2c1449395d947e4a51c31ecb5e81062c5ce8f9))
- precalculate template metadata and optimize DOM updates (hydration) ([a0b6510](https://github.com/tjdav/coralite/commit/a0b6510285f3053d77cc17eebf916ea31e10921e))
- replace blocking readFileSync with async readFile in CLI auto-fixers ([f629341](https://github.com/tjdav/coralite/commit/f62934143236b163a37416e2ebc931ee5c50e218))
- replace inline Array lookups with Set constants (validator) ([ed2d978](https://github.com/tjdav/coralite/commit/ed2d97813cedfd0d0ee1485e4112d84ee87cc168))
- replace inline array lookups with Set constants (page-validator) ([6ff6875](https://github.com/tjdav/coralite/commit/6ff6875f8e17808d25e0c9cabdded2f7b27b66ac))
- pre-compile binding tokens and fast-path single-token updates (element) ([7838ba3](https://github.com/tjdav/coralite/commit/7838ba3aa3fd6a231f4f74dd89e5706122f79f66))
- optimize state proxy set trap and slot observer tracking (coralite-element) ([255d587](https://github.com/tjdav/coralite/commit/255d5875533bb9fdb231bf2a5378bc6a62f14247))
- optimize bulk DOM row creation (benchmarks) ([4b4a7af](https://github.com/tjdav/coralite/commit/4b4a7afcde80b2b627aa286e90089d09d551e2f1))
- use surgical clear in coralite reactivity app (benchmarks) ([fe65700](https://github.com/tjdav/coralite/commit/fe65700666a6d7f16aa9ffe884a0bbb7764ceab3))
- de-allocate observer flush using O(1) double-buffer pointer swap (observer) ([d2a6e04](https://github.com/tjdav/coralite/commit/d2a6e0454460c61f9c9857f95cdf8c3f64f1fded))
- eliminate proxy allocation churn on array item reads (core) ([64e424d](https://github.com/tjdav/coralite/commit/64e424d581c9533ae9fbaa8dff5b2d88b35bf519))
- unify reactive microtask batching and add _needsDOMUpdate fast-path ([68960c3](https://github.com/tjdav/coralite/commit/68960c3391ce15fc9b4e908af05ae0725fd572dc))
- optimize cold-start parsing and queue scoping (renderer) ([1e434a2](https://github.com/tjdav/coralite/commit/1e434a2c581efb06c719a4496cde8c3b1bd25fc1))
- optimize isEmptyFunction with character scan (script-manager) ([8335f41](https://github.com/tjdav/coralite/commit/8335f41f8a2b59c9e2a419e6581518df0abe5ea6))
- optimize directory validation with async file I/O (validator) ([b370150](https://github.com/tjdav/coralite/commit/b3701500aed76853800c11b2c9b045918fe2360d))
- optimize DOM ref traversal and remove Array allocations ([57e929f](https://github.com/tjdav/coralite/commit/57e929f8cf2ec6ff225ffbf983627406365ee3e3))
- replace synchronous fs methods with async fs/promises in plugin-validator (coralite) ([ecb7068](https://github.com/tjdav/coralite/commit/ecb70686b47d11d9834cc1df0cb91462d4c2f797))
- optimize selector pseudo-node traversals in transformCss ([f17f1af](https://github.com/tjdav/coralite/commit/f17f1afc8dc4bfdf9212098e1cc41e247eb31199))

### 📚 Documentation

- restructure llms.txt into index with modular topics and full reference (manifest) ([1c477c2](https://github.com/tjdav/coralite/commit/1c477c2a705ed3c9010d05061ed83346ebb7855f))
- move JSDoc block to function declaration (router) ([9562604](https://github.com/tjdav/coralite/commit/9562604e657a5b31efc6888dffc009699b69b364))
- establish agent documentation structure ([be5f240](https://github.com/tjdav/coralite/commit/be5f240267d7cfffe501eb14da3308f7825e8374))
- overhaul plugin architecture to use Two-Phase Curried Context ([7214560](https://github.com/tjdav/coralite/commit/7214560500f27abda91c55df72178b63177c56df))
- documentation with reactive styling and slot features (coralite) ([fd65f2f](https://github.com/tjdav/coralite/commit/fd65f2f2dda59284c693793091d1a4f42ebdd4f2))
- Improve CSS scoping documentation and update user-card component (coralite) ([9789089](https://github.com/tjdav/coralite/commit/97890890bc8114e63e14a930cc813a1de37f29c9))

### 🎨 Styles

- fix test lint errors ([9ebe1d8](https://github.com/tjdav/coralite/commit/9ebe1d8369cea214b496d6f8dc01ddad4bde04a3))
- fix linting and formatting errors ([6b9d471](https://github.com/tjdav/coralite/commit/6b9d4714edf2500df84bacb29b10f83eb9236919))

### ♻️ Code Refactoring

- align release post generator and docs with static-first framing (cli) ([9fcd044](https://github.com/tjdav/coralite/commit/9fcd044d50ed454373a03099ec26f044df0bdef1))
- move core files to final paths (server) ([deced12](https://github.com/tjdav/coralite/commit/deced12eecd002217b68a87de644b8834e9893fa))
- move page files to subdirectory (server) ([da6d66e](https://github.com/tjdav/coralite/commit/da6d66e395c16ac94451610289235c31ebfef061))
- move component files to subdirectory (server) ([a73a30f](https://github.com/tjdav/coralite/commit/a73a30ff7b8f40c24cef73a8e4b73532acb6a52b))
- move plugin files to subdirectory (server) ([85de4d8](https://github.com/tjdav/coralite/commit/85de4d8b613c52e65779e9fcb23572c5a7b1eb62))
- move server subdirectories to lib/server (server) ([5c8998a](https://github.com/tjdav/coralite/commit/5c8998a9981cea268779e8e69064c04b7bd162b5))
- move root server files to lib/server (server) ([cc27e22](https://github.com/tjdav/coralite/commit/cc27e22dbcda4f8586847a7ad76f23c4845fcebd))
- restore lib/client directory structure (client) ([1bde935](https://github.com/tjdav/coralite/commit/1bde935982a42d229e654d82c94484d30b667ec9))
- move isomorphic utils to lib/shared (shared) ([41eaa12](https://github.com/tjdav/coralite/commit/41eaa122a8e51933a723c2ea64134ea8109683c9))
- inline plugin and add e2e tests (lists) ([f6c16c8](https://github.com/tjdav/coralite/commit/f6c16c8cd5072c8640435c7c98a7f3067eab6547))
- move coralite-scripts libraries into coralite (cli) ([dbed7cc](https://github.com/tjdav/coralite/commit/dbed7cc8400e26c1efb0cf716dc4e932ce9cdbbf))
- move lib into server/client/shared/validator ([036456b](https://github.com/tjdav/coralite/commit/036456be0fbb0c0c4de4c55c5fd7926be468b3b3))
- simplify report summary aggregation and configure dev type resolution (cli) ([d1c4e52](https://github.com/tjdav/coralite/commit/d1c4e52c9f861c76e4b85e16185feec87025f1d5))
- align Coralite shortcuts and architectural contracts ([6a8a9dc](https://github.com/tjdav/coralite/commit/6a8a9dca2c3ef6cfb307699a51bf0b5bd25f8a5b))
- canonicalize FACE context API to onForm* hooks & live getters (coralite) ([c3bfdb2](https://github.com/tjdav/coralite/commit/c3bfdb2c15cb7058c2ab0689760176eb48d21d29))
- decompose createComponentDefinition into private helpers (coralite) ([01f06d7](https://github.com/tjdav/coralite/commit/01f06d7202a0b86395bdbf39a0d6817f476784e4))
- deduplicate _createReactiveProxy internal machinery (runtime) ([d001a54](https://github.com/tjdav/coralite/commit/d001a5435dc82c237a11387e7c9341e00a429d14))
- decompose validateComponentSource into modular passes (validator) ([ddc3d41](https://github.com/tjdav/coralite/commit/ddc3d41092103c19eca73233acdefa0d07d6bbf2))
- dry context value accessors and deduplicate ref and kebab helpers (context) ([adf9684](https://github.com/tjdav/coralite/commit/adf968479ed38240a78a3fa5aaf8730878d712c1))
- consolidate W3C Context Protocol helpers across SSR, script manager, and client runtime ([af517f3](https://github.com/tjdav/coralite/commit/af517f372141e4812b0b6502733aa2e83170cdaa))
- dry isContextMap helper and harmonize hasProvideEntries (context) ([abb192b](https://github.com/tjdav/coralite/commit/abb192bf1ec4f7313e928a7e9d8b0bbdd8b54f00))
- unify getters to single context argument ({ state, root, refs, signal }) (core) ([bb650b0](https://github.com/tjdav/coralite/commit/bb650b0521f28f7a6b753b93e5643023ec9a4cbc))
- centralize linear-time scanning utilities (#122, #121, #115) (utils) ([#122](https://github.com/tjdav/coralite/pull/122)) ([53803e6](https://github.com/tjdav/coralite/commit/53803e6730cef1e923258bc50dfc6275318198d9))
- Remove unnecessary @ts-ignore annotations in coralite.js ([c75d279](https://github.com/tjdav/coralite/commit/c75d279dd5381d467a8b7cffb912b7e925e2ce1e))
- extract attribute and DOM utilities from coralite-element (coralite) ([31427a8](https://github.com/tjdav/coralite/commit/31427a8a574564f04f8e9aec14e73b25a34f8020))
- extract attribute and dom utilities into dedicated modules ([1dddb42](https://github.com/tjdav/coralite/commit/1dddb42ff1c34f0bae2f1e385af5ec84577b20b0))
- rename compileAllInstances to compileComponents ([97ebf54](https://github.com/tjdav/coralite/commit/97ebf54f5fb64fb7cc5c75386739158724170335))
- Harden reactive error state proxy (coralite-element) ([50a33e5](https://github.com/tjdav/coralite/commit/50a33e533ca2929d1bd44d3ef92fcf13fa74c2a2))
- deduplicate executeAttributeValidator and enforce transform return semantics (coralite) ([d7e01c7](https://github.com/tjdav/coralite/commit/d7e01c7231fd07d8ad8f852f3263dc08cf1618e2))
- dedupe executeAttributeValidator and normalize errors (attributes) ([42c4d6b](https://github.com/tjdav/coralite/commit/42c4d6b1acfad36260e974e40c800d78313208e5))

### ✅ Tests

- add e2e coverage for virtual outlet component and auto-wrapping (router) ([6853cd9](https://github.com/tjdav/coralite/commit/6853cd97a04db5482d7ce254d2d726ad0d7cc0f3))
- scope check-types tests to component domain with pages and plugins disabled (type-checker) ([1b564b3](https://github.com/tjdav/coralite/commit/1b564b31d2532b8e70fb2bed4bcfa242ea642355))
- assert devtools inspection APIs stripped in production mode (E2E-18) (test) ([9bf9458](https://github.com/tjdav/coralite/commit/9bf94581940b4f1e1da47fb2c64c5b3f25e5d0b1))
- canonicalize style placement in nested-ref fixture (E2E-15) (component) ([cdfcc16](https://github.com/tjdav/coralite/commit/cdfcc16e4d00cb7103d3ff5b9c4ddee7965a0f6e))
- await navigation swap in router spec (E2E-19) (router) ([8ef4e7b](https://github.com/tjdav/coralite/commit/8ef4e7b9b11a95fc8852be7d266efa0ab3f101d0))
- fix router VT state leak and complete startViewTransition mock (E2E-19) ([759d128](https://github.com/tjdav/coralite/commit/759d128c1b6d9297bc8efb4dedf9dbaa46642039))
- fix plugin E2E assertions for clean URLs and fixture shape (E2E-14) ([ff09998](https://github.com/tjdav/coralite/commit/ff0999853777d107a081ad5e9b8e8bbb44581358))
- shadow document.startViewTransition on instance (router) ([fd48611](https://github.com/tjdav/coralite/commit/fd48611fc78bdef0854a160ea261e568b05d23cb))
- wrap top-level browser APIs in client() (E2E-2) (fixtures) ([cbe61b5](https://github.com/tjdav/coralite/commit/cbe61b5dfd4475eb665ad45151fdccf3961788b2))
- add missing definePage imports (E2E-C-fix) (fixtures) ([6271548](https://github.com/tjdav/coralite/commit/6271548a80f67aaa7fc0742dd0c21ca347e5263c))
- resolve codemod/expected-with-imports failure (E2E-D) (fixtures) ([5321a2b](https://github.com/tjdav/coralite/commit/5321a2b0982d3b389cab3775f9c06c2dfb03c0e1))
- expected-failures manifest separates intentional fixtures from real bugs (E2E-A) (build) ([12b3ea7](https://github.com/tjdav/coralite/commit/12b3ea7e32138471721d39c4b2e66044bf1acc6a))
- align async-getter-dependency-tracking with P1.11 (FIX-D2b) ([2e130c2](https://github.com/tjdav/coralite/commit/2e130c29a42b0a6f234b0fab6700a6bab64c3370))
- align 4 stale tests with current slot/context behavior (FIX-D8a) ([4413a55](https://github.com/tjdav/coralite/commit/4413a554317efe920c16fd0a1aed1932913776a0))
- scope check-types invocation to components (FIX-D8b) ([2ff0fe4](https://github.com/tjdav/coralite/commit/2ff0fe45e8af7d8975f3af31ae75c5a0d3ff4094))
- fix CWD-doubled fixture paths in template-extraction.spec (FIX-D7) ([9349999](https://github.com/tjdav/coralite/commit/93499993930427c22b03f959dffc3a83b8b2b3a8))
- fix four failing unit tests (FIX-D6) ([e6e090e](https://github.com/tjdav/coralite/commit/e6e090e89d3cb00d191810dac9282ce9593fc173))
- add end-to-end testing for the SPA router (e2e) ([bcfdeb5](https://github.com/tjdav/coralite/commit/bcfdeb579b9fbb2aafed2332fef2314ec50917f4))
- backfill high-value coverage gaps (FACE, CLI, SRI, CSP, attributes) (coralite) ([0297c01](https://github.com/tjdav/coralite/commit/0297c01c89e3a0acec77e3e537e368a60df2ff20))
- consolidate core element specs and backfill CSP/ScriptManager/attribute coverage gaps (coralite) ([a751891](https://github.com/tjdav/coralite/commit/a751891505c129a85d04fef12a397bb5a6661688))
- consolidate script-manager, parse, and ISR specs (coralite) ([5e57f67](https://github.com/tjdav/coralite/commit/5e57f6714fdbe0e06475aaa137bc088bceee4612))
- deduplicate attributes validation tests across spec files (coralite) ([2000a1d](https://github.com/tjdav/coralite/commit/2000a1df8b68a344e8dc6441d5c63f9ec756ab84))
- consolidate plugin and CSP specs — remove mirrored/duplicate tests (coralite) ([dc6efc1](https://github.com/tjdav/coralite/commit/dc6efc12f7a235d3925dea8704e86624c282ec97))
- fix test hygiene — isolate tmp dirs, remove node_modules pollution, relocate benchmark specs (coralite) ([134d798](https://github.com/tjdav/coralite/commit/134d798ddd509c76e96c2693633dff0757bbcbf6))
- consolidate -coverage spec files into primary specs (coralite) ([ce14ea4](https://github.com/tjdav/coralite/commit/ce14ea4d1148de9be6a01cc9e029cd253b23a9d9))
- add comprehensive E2E test coverage and bundler alignment for W3C Context Protocol (context) ([692b861](https://github.com/tjdav/coralite/commit/692b861c15533032eade1d3cb11640b6d16e69f8))
- add scoped styles Playwright E2E test suite (coralite) ([e85cf33](https://github.com/tjdav/coralite/commit/e85cf33bc4e95438a2a93bf38b0af243820e2a32))
- add unit tests for late :host ordering, stylesheet consolidation, and imperative boundary stamping (coralite) ([e456b64](https://github.com/tjdav/coralite/commit/e456b64fbcd3b90b5a890f300779a8628317170c))
- consolidate and modularize e2e test suite (e2e) ([a75a5e8](https://github.com/tjdav/coralite/commit/a75a5e897880a80629b91efec4f1f9b0c8f97dfe))

### 📦 Build System

- add prepack hook, include plugins in files, and update release checks (release) ([4396127](https://github.com/tjdav/coralite/commit/439612739c81d9fec2d7de93e0ad98bf2ef0bb7a))
- transition build:lib to esbuild.config.js and update CLI imports (coralite) ([12dff41](https://github.com/tjdav/coralite/commit/12dff41548c5e3892a10f8a21e088af28d2fbbb8))

### 🧹 Chores

- update repository location to github (config) ([c59979a](https://github.com/tjdav/coralite/commit/c59979a1a9b0171d4789fd6736bc282c4a25788b))
- remove internal suites 01 & 03 and rename pnpm bench to pnpm bench:internal (bench) ([e8f5a56](https://github.com/tjdav/coralite/commit/e8f5a5627c84377f8cefb1d6959074c7072711a1))
- resolve merge conflicts favoring v1 architecture ([45bde40](https://github.com/tjdav/coralite/commit/45bde4077e98d751ea96a6fc33707ca595d0dac7))
- prepare v1.0.0-rc.6 release (release) ([e0e9456](https://github.com/tjdav/coralite/commit/e0e9456646a276ca0fd29c2824c688fb5e26635c))
- add optimized coralite-opt implementation (bench) ([21bea48](https://github.com/tjdav/coralite/commit/21bea48861ba929f02a90e2a4695e4954991d1c7))
- refactor benchmark to use coralite components (bench) ([0256469](https://github.com/tjdav/coralite/commit/02564695cd3c6f44541b1f942e9a31434a452f62))
- update tests for removed _scheduleUpdate internal (test) ([d8e7923](https://github.com/tjdav/coralite/commit/d8e79233544eafe07c39b2e255a74d9985bd83fe))
- fix lint errors in signals, compiler-optimizations, dev-server-optimizations ([f9f1063](https://github.com/tjdav/coralite/commit/f9f1063e6ec58006a97c98cba4aa4457c44e62b0))
- audit and fix optimization flag gating (compiler) ([6f0d676](https://github.com/tjdav/coralite/commit/6f0d676c3f75f7786d546ae0f19fc6ddc7f8757b))
- resolve EX-003 flagged test files (test) ([1beb31e](https://github.com/tjdav/coralite/commit/1beb31e1a0224bbe1bbe920308d442dc7454c1eb))
- establish benchmark results infrastructure (bench) ([97294c0](https://github.com/tjdav/coralite/commit/97294c05d9be06c418d47365c51a228d873ace48))
- fix remaining lint errors in server and scripts packages ([714d97d](https://github.com/tjdav/coralite/commit/714d97de888217f7673315493519648c1a46ab8f))
- fix test suite lint errors (test) ([b214413](https://github.com/tjdav/coralite/commit/b2144133e0333d462f9c0c5b4fce0bb581469bbd))
- fix source and runtime lint errors ([e77cee9](https://github.com/tjdav/coralite/commit/e77cee92584a103035004817743024aa8737db9f))
- establish smoke test suite (test) ([95f4127](https://github.com/tjdav/coralite/commit/95f4127d163b8adc95fdfebe9c343768e6bc9dca))
- clean up ESLint violations in coralite package ([fe3dba0](https://github.com/tjdav/coralite/commit/fe3dba0c0724eafc9fbb0cb6e5b93c3ef3391dcf))
- Make coralite.js executable ([f248b02](https://github.com/tjdav/coralite/commit/f248b024a893b728d4ec57f7632a4e8c813f53c3))
- update Node.js engine requirements across packages ([5c2c714](https://github.com/tjdav/coralite/commit/5c2c714ab11c7a6756ec0ab12a36291b9bf72b3c))
- bump minimum required Node.js version to 22.0.0 (deps) ([d4405ad](https://github.com/tjdav/coralite/commit/d4405adadd20eff63c6a93b057a3eee3b075c79a))
- Update Coralite performance metrics and results (benchmarks) ([b98d612](https://github.com/tjdav/coralite/commit/b98d61249ec8b8d43b900c6fc3eb76cceccae8cf))
- Remove unnecessary llms copy step from package.json build scripts (packages/coralite) ([76a10dd](https://github.com/tjdav/coralite/commit/76a10ddf478cb20ff4f578ba4043b191fdca51f0))

### 💥 Breaking Changes

- rename depends to dependencies ([949a0e4](https://github.com/tjdav/coralite/commit/949a0e49e4d85943f9d17aab4578f9123209c63d))

### 🔨 Other Changes

- release(coralite): version 1.0.0-rc.10 ([243d31c](https://github.com/tjdav/coralite/commit/243d31c34b24645566653fca5a587ea022b187e5))
- release(coralite): version 1.0.0-rc.9 ([2ad293f](https://github.com/tjdav/coralite/commit/2ad293f61464ce760eff34cc0244aae550c6c16c))
- release(coralite): version 1.0.0-rc.8 ([93d2c12](https://github.com/tjdav/coralite/commit/93d2c12bd243a3f3b01ee72740461d903eec15d5))
- Merge pull request #189 from tjdav/jules-4335750748941847411-4993eda9 ([#189](https://github.com/tjdav/coralite/pull/189)) ([d1f66b9](https://github.com/tjdav/coralite/commit/d1f66b97a510ab11bd7a63e3301c8c49b529627a))
- Merge pull request #188 from tjdav/jules-16619259610152010077-5384acba ([#188](https://github.com/tjdav/coralite/pull/188)) ([468734c](https://github.com/tjdav/coralite/commit/468734c7152ba4ff3a71d14371b9868780eda85e))
- Merge pull request #187 from tjdav/jules-18150671229542047381-216ac682 ([#187](https://github.com/tjdav/coralite/pull/187)) ([2f761a3](https://github.com/tjdav/coralite/commit/2f761a3552e0c589a7cfd47ca18cff077876384c))
- Merge pull request #184 from tjdav/jules-11565391920899301331-bd876ba2 ([#184](https://github.com/tjdav/coralite/pull/184)) ([4a2f688](https://github.com/tjdav/coralite/commit/4a2f6888a739e688cf8dd80e61ec9b9dc100664a))
- Fix(compiler): read dynamic getters via _state in compiled updaters ([6a89657](https://github.com/tjdav/coralite/commit/6a89657dc049fe1c6eb96887580b338bf7cedcc8))
- Merge pull request #183 from tjdav/e2e-11-vt-finished-hang-9034151600085175816 ([#183](https://github.com/tjdav/coralite/pull/183)) ([e325fa4](https://github.com/tjdav/coralite/commit/e325fa49dd2de050d914312e52659a15d443e01a))
- Merge pull request #182 from tjdav/e2e-10-lists-app-base-url-5176250194040427635 ([#182](https://github.com/tjdav/coralite/pull/182)) ([0fed8c4](https://github.com/tjdav/coralite/commit/0fed8c4a48fbb84818973c058b2aa6e8d7d406e2))
- types: add JSDoc globals typedefs and adopt in page-runtime (TYPES-A) ([ff50545](https://github.com/tjdav/coralite/commit/ff5054521f6de2f8b1aa8cf6e7483c9fdaaf8c5a))
- Merge pull request #173 from tjdav/fix-wrap-browser-apis-e2e-2-5391471885642229360 ([#173](https://github.com/tjdav/coralite/pull/173)) ([e7e5e4c](https://github.com/tjdav/coralite/commit/e7e5e4c0cc46260301dd888e878e4cab9567c23c))
- Merge pull request #172 from tjdav/test-fixtures-define-page-imports-13389635911413951525 ([#172](https://github.com/tjdav/coralite/pull/172)) ([b3d4eaf](https://github.com/tjdav/coralite/commit/b3d4eafe5d5673594d772318d3e976c4883fed8a))
- I have prepared the v1.0.0-rc.7 release (superseding broken rc.6): ([16adb87](https://github.com/tjdav/coralite/commit/16adb873247ff8cdbcc3f94ee3b34c3a41bb5621))
- Merge pull request #158 from tjdav/fix-define-plugin-name-override-10460379187143010178 ([#158](https://github.com/tjdav/coralite/pull/158)) ([0f69487](https://github.com/tjdav/coralite/commit/0f694875a12bbb5e51868140f94f7850baa4d255))
- Merge pull request #156 from tjdav/jules-15252413366655270403-a0b90daf ([#156](https://github.com/tjdav/coralite/pull/156)) ([57d627c](https://github.com/tjdav/coralite/commit/57d627c9af42f94aac4d121cff23d84c436ecb28))
- Merge pull request #155 from tjdav/jules-11808908151849027960-7943ffe6 ([#155](https://github.com/tjdav/coralite/pull/155)) ([bbe84b5](https://github.com/tjdav/coralite/commit/bbe84b500083b268186ba182617f474cfc53a122))
- Merge pull request #153 from tjdav/fix-sync-getters-resolved-async-values-17883477122915118552 ([#153](https://github.com/tjdav/coralite/pull/153)) ([df75d6f](https://github.com/tjdav/coralite/commit/df75d6fc3a027f6ffe5a779eb4b07eed2b4aa2ee))
- Merge pull request #142 from tjdav/fix/cli-type-errors-deprecated-scripts ([#142](https://github.com/tjdav/coralite/pull/142)) ([04e5439](https://github.com/tjdav/coralite/commit/04e543912f935194b09a39f67edfdc1cf0649f07))
- Merge pull request #138 from tjdav/fix-router-view-transitions-config-7585583246811324629 ([#138](https://github.com/tjdav/coralite/pull/138)) ([1ff0b1a](https://github.com/tjdav/coralite/commit/1ff0b1a10bd7d472e4614a8c1da0c03087757f77))
- Merge pull request #137 from tjdav/fix-observer-record-adjacent-swap-14304074209016513126 ([#137](https://github.com/tjdav/coralite/pull/137)) ([2a329af](https://github.com/tjdav/coralite/commit/2a329af454a71b4db6e9dff55c5833df5f33eff9))
- Merge branch 'v1' into fix-p7-07-e2e-bugs-18027401069087870455 ([7095713](https://github.com/tjdav/coralite/commit/7095713d6acb3882854defe8bfac392143f27522))
- Merge pull request #102 from tjdav/feat-p8-05a-reject-defensive-guards-2202135925892886581 ([#102](https://github.com/tjdav/coralite/pull/102)) ([f1d755e](https://github.com/tjdav/coralite/commit/f1d755e6fea7e1703a8feaefec7c342e57da9503))
- Merge pull request #93 from tjdav/feat-p8-02-reserved-prefix-8373815337871001696 ([#93](https://github.com/tjdav/coralite/pull/93)) ([219b6ba](https://github.com/tjdav/coralite/commit/219b6ba22ba3ace10ef224c9efd9e4d334f76bc3))
- Merge pull request #92 from tjdav/feat-p4-02-signal-backed-state-613661955159462576 ([#92](https://github.com/tjdav/coralite/pull/92)) ([166d12d](https://github.com/tjdav/coralite/commit/166d12dbc243061c27628764565865dde06e7dd3))
- Merge pull request #86 from tjdav/feat-p7-01-router-skeleton-17341438549864422592 ([#86](https://github.com/tjdav/coralite/pull/86)) ([0739104](https://github.com/tjdav/coralite/commit/07391047433a3c05d74c58c601f86bcd3da8b50e))
- Merge pull request #83 from tjdav/feat-p5-01b-merge-cli-commands-2018530910741116132 ([#83](https://github.com/tjdav/coralite/pull/83)) ([0916cc5](https://github.com/tjdav/coralite/commit/0916cc5d9c6b7e7e35eecbe2f2492fbfb9e9e32e))
- Merge pull request #82 from tjdav/chore-p3-08-flag-audit-10851261971825499355 ([#82](https://github.com/tjdav/coralite/pull/82)) ([de67674](https://github.com/tjdav/coralite/commit/de6767465f3f62e27f01720145014085e329827f))
- Merge branch 'v1' into feat-p3-07-reconcile-minimal-89175541411285108 ([4b607b6](https://github.com/tjdav/coralite/commit/4b607b60989b9fbac1f92d1d02ff8f7c749a5956))
- Merge branch 'v1' into refactor-p5-01a-move-cli-libs-2575291463790800772 ([3fa7e57](https://github.com/tjdav/coralite/commit/3fa7e57147aae8c956a4a1c6b485029a265b2323))
- Merge pull request #77 from tjdav/feat-p6-02-check-types-13310912552439509405 ([#77](https://github.com/tjdav/coralite/pull/77)) ([3c3a6a3](https://github.com/tjdav/coralite/commit/3c3a6a3ae2b679a5183fbbc821dc709d4758edbc))
- Merge pull request #76 from tjdav/feat-p3-06-nodevalue-text-bindings-13267093838018389501 ([#76](https://github.com/tjdav/coralite/pull/76)) ([97eea43](https://github.com/tjdav/coralite/commit/97eea4341a2195480139cc87c70135214bd10f4e))
- Merge branch 'v1' into feat-p6-01-volar-type-checker-11945042088902131043 ([fcc8099](https://github.com/tjdav/coralite/commit/fcc8099e85705ec19b86c6d66ed368a27d29d5fc))
- Merge pull request #74 from tjdav/feat-p6-04-testing-api-3359416786060696339 ([#74](https://github.com/tjdav/coralite/pull/74)) ([7b44d1b](https://github.com/tjdav/coralite/commit/7b44d1b0bd23bbc2ac08bd520a42215316210d22))
- Merge pull request #73 from tjdav/feat-p6-05-csp-modes-4972636609801982166 ([#73](https://github.com/tjdav/coralite/pull/73)) ([aff7be0](https://github.com/tjdav/coralite/commit/aff7be07c8b13ba869c247872039b03d4fc6df73))
- Merge branch 'v1' into chore-p0-00m-update-flagged-tests-10566162879816258241 ([c7b5084](https://github.com/tjdav/coralite/commit/c7b5084cdc52e5577e6276401636fc9d9122e7e9))
- Merge pull request #67 from tjdav/feat-p3-05-binding-tree-657611786564808924 ([#67](https://github.com/tjdav/coralite/pull/67)) ([49cb192](https://github.com/tjdav/coralite/commit/49cb192652ce9a7c3e59ca472146b6c3eeb3ebdf))
- Merge pull request #65 from tjdav/feat-p5-05a-unified-config-schema-1410071414905709201 ([#65](https://github.com/tjdav/coralite/pull/65)) ([588fc34](https://github.com/tjdav/coralite/commit/588fc347185926092e8f0190269cd04dd814adee))
- Merge pull request #52 from tjdav/feat-p2-10-404-convention-4259469486650003405 ([#52](https://github.com/tjdav/coralite/pull/52)) ([722ab48](https://github.com/tjdav/coralite/commit/722ab483d5b344ce767a8d6d8461257c8d71bd9e))
- Merge pull request #35 from tjdav/chore-p0-00g-smoke-test-suite-8198228487313466311 ([#35](https://github.com/tjdav/coralite/pull/35)) ([1bbbfc4](https://github.com/tjdav/coralite/commit/1bbbfc428a98109fc9e2ca41f85f115c56a13852))
- Revert "Chore coralite lint cleanup 7428176849934218366" ([dcd4d3a](https://github.com/tjdav/coralite/commit/dcd4d3a034732249d81177ad3453900f768c0294))
- Revert "chore: clean up ESLint violations in coralite package" ([532bc9c](https://github.com/tjdav/coralite/commit/532bc9c4484de33325058e3647af7b37b739ed2b))
- release(coralite): version 1.0.0-rc.5 ([86b4aff](https://github.com/tjdav/coralite/commit/86b4aff11fa503b9d3bb9e8c5e4096113b827d4e))
- release(coralite): version 1.0.0-rc.4 ([3f7fce5](https://github.com/tjdav/coralite/commit/3f7fce5b3aa72c75674a15c98f6a83eb607b7b72))
- release(coralite): version 1.0.0-rc.3 ([247d15d](https://github.com/tjdav/coralite/commit/247d15dbac37db6e9dcdf823b156b538e2b51fb9))
- release(coralite): version 1.0.0-rc.2 ([1f79b6b](https://github.com/tjdav/coralite/commit/1f79b6bedca94ae29d6d800b2c057e5b52fa8719))
- release(coralite): version 1.0.0-rc.1 ([1fd53b9](https://github.com/tjdav/coralite/commit/1fd53b9ad8262cb9baeb2bbc715f1602950c2242))
- release(coralite): version 1.0.0-rc.0 ([e726afc](https://github.com/tjdav/coralite/commit/e726afc504ca639eaf13059663201aaad34bbe30))
- docs and ssr: sync attribute docs and refine ssr validation warnings ([144db9c](https://github.com/tjdav/coralite/commit/144db9c6143df3510391bb241b647c57b3cb1143))

### 🔗 Pull Requests

- [#35](https://github.com/tjdav/coralite/pull/35)
- [#52](https://github.com/tjdav/coralite/pull/52)
- [#65](https://github.com/tjdav/coralite/pull/65)
- [#67](https://github.com/tjdav/coralite/pull/67)
- [#73](https://github.com/tjdav/coralite/pull/73)
- [#74](https://github.com/tjdav/coralite/pull/74)
- [#76](https://github.com/tjdav/coralite/pull/76)
- [#77](https://github.com/tjdav/coralite/pull/77)
- [#82](https://github.com/tjdav/coralite/pull/82)
- [#83](https://github.com/tjdav/coralite/pull/83)
- [#86](https://github.com/tjdav/coralite/pull/86)
- [#92](https://github.com/tjdav/coralite/pull/92)
- [#93](https://github.com/tjdav/coralite/pull/93)
- [#102](https://github.com/tjdav/coralite/pull/102)
- [#122](https://github.com/tjdav/coralite/pull/122)
- [#137](https://github.com/tjdav/coralite/pull/137)
- [#138](https://github.com/tjdav/coralite/pull/138)
- [#142](https://github.com/tjdav/coralite/pull/142)
- [#153](https://github.com/tjdav/coralite/pull/153)
- [#155](https://github.com/tjdav/coralite/pull/155)
- [#156](https://github.com/tjdav/coralite/pull/156)
- [#158](https://github.com/tjdav/coralite/pull/158)
- [#172](https://github.com/tjdav/coralite/pull/172)
- [#173](https://github.com/tjdav/coralite/pull/173)
- [#182](https://github.com/tjdav/coralite/pull/182)
- [#183](https://github.com/tjdav/coralite/pull/183)
- [#184](https://github.com/tjdav/coralite/pull/184)
- [#187](https://github.com/tjdav/coralite/pull/187)
- [#188](https://github.com/tjdav/coralite/pull/188)
- [#189](https://github.com/tjdav/coralite/pull/189)


## v1.0.0-rc.10

> Comparing `coralite-v1.0.0-rc.9` to `HEAD`

**Summary:** 9 commits

### ✨ Features

- exclude test files from production components and document fixture conventions (config) ([0b46c12](https://github.com/tjdav/coralite/commit/0b46c1279b40b231fcf8d1dcb2979716de8a7e60))
- clarify zero-js static contracts, ban passthrough getters, and harden ast guards (component) ([c1dbec3](https://github.com/tjdav/coralite/commit/c1dbec38da48417c6e6c1c0cbca0bdb31a8664db))
- inject plugin context into page server and client handlers (plugin) ([9ed9e7d](https://github.com/tjdav/coralite/commit/9ed9e7da2a2f76e961970a7f7803e0491f70c735))
- isolate test fixtures and exclude test files from production pages (config) ([b506b38](https://github.com/tjdav/coralite/commit/b506b3863dda71d5fb8069553438b053d106bb8e))
- add multi-framework comparative benchmarking capabilities (test) ([ceacd2a](https://github.com/tjdav/coralite/commit/ceacd2a718f1464c19d74697a66fe32bf7746624))

### 🐛 Bug Fixes

- tighten AST node type guards to prevent state collision (types) ([5707d7e](https://github.com/tjdav/coralite/commit/5707d7e0ccfd7267ac7242894dcf8d1bce7da93f))

### 📚 Documentation

- restructure llms.txt into index with modular topics and full reference (manifest) ([1c477c2](https://github.com/tjdav/coralite/commit/1c477c2a705ed3c9010d05061ed83346ebb7855f))

### ♻️ Code Refactoring

- align release post generator and docs with static-first framing (cli) ([9fcd044](https://github.com/tjdav/coralite/commit/9fcd044d50ed454373a03099ec26f044df0bdef1))

### 🧹 Chores

- update repository location to github (config) ([c59979a](https://github.com/tjdav/coralite/commit/c59979a1a9b0171d4789fd6736bc282c4a25788b))


## v1.0.0-rc.9

> Comparing `coralite-v1.0.0-rc.8` to `HEAD`

**Summary:** 1 commit

### ✨ Features

- add named exports support and modernize documentation (component) ([a9f921f](https://codeberg.org/tjdavid/coralite/commit/a9f921f4986684d34df0c6f0a74a608252dba121))


## v1.0.0-rc.8

> Comparing `coralite-v1.0.0-rc.7` to `HEAD`

**Summary:** 41 commits, 8 pull requests

### 🐛 Bug Fixes

- generalize virtual and plugin component resolution (validator) ([fab98a0](https://codeberg.org/tjdavid/coralite/commit/fab98a0d9a055886ae50ccd53969a26173df3d76))
- skip missing public dir, recognize router-outlet, and add pack smoke test (cli) ([310133a](https://codeberg.org/tjdavid/coralite/commit/310133a6319880ca2735e1b69bc39a4c9d521850))
- support remote URL imports natively without TS2307 errors (type-checker) ([ee4a9b6](https://codeberg.org/tjdavid/coralite/commit/ee4a9b61fc25a22a713d029f98558c73a7195c31))
- resolve slot-indexed bindings in single-pass traversal and element path (E2E-16) (component) ([3accb70](https://codeberg.org/tjdavid/coralite/commit/3accb708ea1abd4048614bb2a6b82d797c35d33d))
- ref resolution across foreign custom element boundaries (E2E-15) (client) ([d66a9ce](https://codeberg.org/tjdavid/coralite/commit/d66a9ceb6d3eb6a81f96f96362275de57b387bc7))
- resolve lifecycle.rendered from compiled updater path (E2E-17) (client) ([4af349c](https://codeberg.org/tjdavid/coralite/commit/4af349caa55f904a097556aba734778cec2d3568))
- run updaters on initial render pass for imperative components (client) ([e34bb4f](https://codeberg.org/tjdavid/coralite/commit/e34bb4ff2c3be02b1c60b72f2159fc68bd77ad5e))
- await transition.updateCallbackDone instead of transition.finished (router) ([f5529cc](https://codeberg.org/tjdavid/coralite/commit/f5529ccafa97a47b22838b803d3f1729f5cbb8c2))
- add baseURL to lists-app fixture build config (E2E-10) (tests) ([963e1fa](https://codeberg.org/tjdavid/coralite/commit/963e1faf081bb4f511a3985478ebadd4f10a8855))
- testing-mode .ready property (E2E-6) (client) ([c2a90fa](https://codeberg.org/tjdavid/coralite/commit/c2a90fa61772ea9c8592e44a5307a69aaaa7211f))
- remove defensive window checks in client context (router) ([5ac4062](https://codeberg.org/tjdavid/coralite/commit/5ac4062e17b6edb6aa60403b01c2a73a537e28e2))
- move performSwap inside client.init — fix serialization (E2E-7) (router) ([d10dc85](https://codeberg.org/tjdavid/coralite/commit/d10dc851b97c473eaadc3a6715c2868373b09292))
- navigate() pipeline — VT gate + outlet swap (E2E-5) (router) ([62ca789](https://codeberg.org/tjdavid/coralite/commit/62ca78984f44a69ada680d337d8362d93ef38f89))
- inject plugin contexts into setupPageRuntime (E2E-4) (client) ([6dea371](https://codeberg.org/tjdavid/coralite/commit/6dea371cebb1e01736972c43410419fb639e2de2))
- move hydration data assignment before async runtime imports (client) ([adbe35c](https://codeberg.org/tjdavid/coralite/commit/adbe35c5c0c64b63dbfe8e0f0970493ad25b3ae0))
- delete duplicate fixture files and remove build collision error swallow (tests) ([da8fcec](https://codeberg.org/tjdavid/coralite/commit/da8fcec8de22d4002962a5d12b5edbad97127e64))
- inline outlet as virtual component — eliminate ENOENT (REL-001a) (router) ([ef780a4](https://codeberg.org/tjdavid/coralite/commit/ef780a449eff9caeb86a2474756240fcc92afdee))

### ✅ Tests

- add e2e coverage for virtual outlet component and auto-wrapping (router) ([6853cd9](https://codeberg.org/tjdavid/coralite/commit/6853cd97a04db5482d7ce254d2d726ad0d7cc0f3))
- scope check-types tests to component domain with pages and plugins disabled (type-checker) ([1b564b3](https://codeberg.org/tjdavid/coralite/commit/1b564b31d2532b8e70fb2bed4bcfa242ea642355))
- assert devtools inspection APIs stripped in production mode (E2E-18) (test) ([9bf9458](https://codeberg.org/tjdavid/coralite/commit/9bf94581940b4f1e1da47fb2c64c5b3f25e5d0b1))
- canonicalize style placement in nested-ref fixture (E2E-15) (component) ([cdfcc16](https://codeberg.org/tjdavid/coralite/commit/cdfcc16e4d00cb7103d3ff5b9c4ddee7965a0f6e))
- await navigation swap in router spec (E2E-19) (router) ([8ef4e7b](https://codeberg.org/tjdavid/coralite/commit/8ef4e7b9b11a95fc8852be7d266efa0ab3f101d0))
- fix router VT state leak and complete startViewTransition mock (E2E-19) ([759d128](https://codeberg.org/tjdavid/coralite/commit/759d128c1b6d9297bc8efb4dedf9dbaa46642039))
- fix plugin E2E assertions for clean URLs and fixture shape (E2E-14) ([ff09998](https://codeberg.org/tjdavid/coralite/commit/ff0999853777d107a081ad5e9b8e8bbb44581358))
- shadow document.startViewTransition on instance (router) ([fd48611](https://codeberg.org/tjdavid/coralite/commit/fd48611fc78bdef0854a160ea261e568b05d23cb))
- wrap top-level browser APIs in client() (E2E-2) (fixtures) ([cbe61b5](https://codeberg.org/tjdavid/coralite/commit/cbe61b5dfd4475eb665ad45151fdccf3961788b2))
- add missing definePage imports (E2E-C-fix) (fixtures) ([6271548](https://codeberg.org/tjdavid/coralite/commit/6271548a80f67aaa7fc0742dd0c21ca347e5263c))
- resolve codemod/expected-with-imports failure (E2E-D) (fixtures) ([5321a2b](https://codeberg.org/tjdavid/coralite/commit/5321a2b0982d3b389cab3775f9c06c2dfb03c0e1))
- expected-failures manifest separates intentional fixtures from real bugs (E2E-A) (build) ([12b3ea7](https://codeberg.org/tjdavid/coralite/commit/12b3ea7e32138471721d39c4b2e66044bf1acc6a))

### 📦 Build System

- add prepack hook, include plugins in files, and update release checks (release) ([4396127](https://codeberg.org/tjdavid/coralite/commit/439612739c81d9fec2d7de93e0ad98bf2ef0bb7a))

### 🔨 Other Changes

- Merge pull request #189 from tjdav/jules-4335750748941847411-4993eda9 ([#189](https://codeberg.org/tjdavid/coralite/pulls/189)) ([d1f66b9](https://codeberg.org/tjdavid/coralite/commit/d1f66b97a510ab11bd7a63e3301c8c49b529627a))
- Merge pull request #188 from tjdav/jules-16619259610152010077-5384acba ([#188](https://codeberg.org/tjdavid/coralite/pulls/188)) ([468734c](https://codeberg.org/tjdavid/coralite/commit/468734c7152ba4ff3a71d14371b9868780eda85e))
- Merge pull request #187 from tjdav/jules-18150671229542047381-216ac682 ([#187](https://codeberg.org/tjdavid/coralite/pulls/187)) ([2f761a3](https://codeberg.org/tjdavid/coralite/commit/2f761a3552e0c589a7cfd47ca18cff077876384c))
- Merge pull request #184 from tjdav/jules-11565391920899301331-bd876ba2 ([#184](https://codeberg.org/tjdavid/coralite/pulls/184)) ([4a2f688](https://codeberg.org/tjdavid/coralite/commit/4a2f6888a739e688cf8dd80e61ec9b9dc100664a))
- Fix(compiler): read dynamic getters via _state in compiled updaters ([6a89657](https://codeberg.org/tjdavid/coralite/commit/6a89657dc049fe1c6eb96887580b338bf7cedcc8))
- Merge pull request #183 from tjdav/e2e-11-vt-finished-hang-9034151600085175816 ([#183](https://codeberg.org/tjdavid/coralite/pulls/183)) ([e325fa4](https://codeberg.org/tjdavid/coralite/commit/e325fa49dd2de050d914312e52659a15d443e01a))
- Merge pull request #182 from tjdav/e2e-10-lists-app-base-url-5176250194040427635 ([#182](https://codeberg.org/tjdavid/coralite/pulls/182)) ([0fed8c4](https://codeberg.org/tjdavid/coralite/commit/0fed8c4a48fbb84818973c058b2aa6e8d7d406e2))
- types: add JSDoc globals typedefs and adopt in page-runtime (TYPES-A) ([ff50545](https://codeberg.org/tjdavid/coralite/commit/ff5054521f6de2f8b1aa8cf6e7483c9fdaaf8c5a))
- Merge pull request #173 from tjdav/fix-wrap-browser-apis-e2e-2-5391471885642229360 ([#173](https://codeberg.org/tjdavid/coralite/pulls/173)) ([e7e5e4c](https://codeberg.org/tjdavid/coralite/commit/e7e5e4c0cc46260301dd888e878e4cab9567c23c))
- Merge pull request #172 from tjdav/test-fixtures-define-page-imports-13389635911413951525 ([#172](https://codeberg.org/tjdavid/coralite/pulls/172)) ([b3d4eaf](https://codeberg.org/tjdavid/coralite/commit/b3d4eafe5d5673594d772318d3e976c4883fed8a))
- I have prepared the v1.0.0-rc.7 release (superseding broken rc.6): ([16adb87](https://codeberg.org/tjdavid/coralite/commit/16adb873247ff8cdbcc3f94ee3b34c3a41bb5621))

### 🔗 Pull Requests

- [#172](https://codeberg.org/tjdavid/coralite/pull/172)
- [#173](https://codeberg.org/tjdavid/coralite/pull/173)
- [#182](https://codeberg.org/tjdavid/coralite/pull/182)
- [#183](https://codeberg.org/tjdavid/coralite/pull/183)
- [#184](https://codeberg.org/tjdavid/coralite/pull/184)
- [#187](https://codeberg.org/tjdavid/coralite/pull/187)
- [#188](https://codeberg.org/tjdavid/coralite/pull/188)
- [#189](https://codeberg.org/tjdavid/coralite/pull/189)


## v1.0.0-rc.6

### Features
- **Signals:** Replaced Proxy-based reactivity with a signal-based primitive for faster, more predictable updates.
- **Global Store:** Added `store` configuration and context key for application-wide reactive state.
- **Lists Plugin:** Added a built-in keyed store, virtualization (auto and window), layouts (grid, masonry, table), and groups.
- **Router Plugin:** Added the opt-in SPA router with `beforeEach` guards and View Transitions support.
- **CLI:** `coralite` now owns all build, dev, and test scripts. `coralite-scripts` is deprecated.
- **Type-Checking:** Added Volar-bridged type checking to `coralite check --types`.
- **Async Getters:** Added support for `async` getters with sync-prologue dependency tracking.
- **Context Protocol:** Updated `provide`/`consume` to support string keys with fallback.
- **Auto-registration:** Core plugins (`lists`, `router`) are now included automatically.

### Breaking Changes
- `coralite-scripts` is deprecated. Use `coralite dev`, `coralite build`, etc.
- `urlStyle` config replaced by `cleanUrls: boolean`.
- `templates` config replaced by `components`.
- Pages using bare exports (`export const paths`) must migrate to `definePage`.
- `style` signature is now `({ state }) => ...`.
- `slots` signature is now `({ nodes, state }) => ...`.

## v1.0.0-rc.5

> Comparing `coralite-v1.0.0-rc.4` to `HEAD`

**Summary:** 7 commits

### ✨ Features

- sanitize raw template token attributes before HTML parsing ([960e702](https://codeberg.org/tjdavid/coralite/commit/960e70272d9f34afb53df29848ff9da26089e499))
- omit empty attribute bindings from DOM nodes ([9d1f633](https://codeberg.org/tjdavid/coralite/commit/9d1f6338df37c2ea7ebaa7cf1fa8d286dab3b18c))

### 🐛 Bug Fixes

- allow positional traversal fallback for foreign element boundaries in getNodeByPath (coralite-element) ([7a34079](https://codeberg.org/tjdavid/coralite/commit/7a34079ec119db8705576c86034b7a2bda5dfb50))
- prevent performance degradation during bulk element creation (coralite) ([557649e](https://codeberg.org/tjdavid/coralite/commit/557649e71bdfe8d938d3d2010dcb82daff2aacab))
- identify component boundaries via data-cid in getNodeByPath (runtime) ([03b1d0b](https://codeberg.org/tjdavid/coralite/commit/03b1d0b4c149bc6b2f5fef0c09f2787fb201d2b8))
- resolve nested slotted component binding paths in getNodeByPath (coralite) ([5ed78ea](https://codeberg.org/tjdavid/coralite/commit/5ed78ea05227328c89c23d96451375ad3f009f9f))
- resolve nested slotted component binding paths in getNodeByPath (coralite) ([b7a0e45](https://codeberg.org/tjdavid/coralite/commit/b7a0e4587ddf88ce399f5e9bf219842560124de2))


## v1.0.0-rc.4

> Comparing `coralite-v1.0.0-rc.3` to `HEAD`

**Summary:** 23 commits

### ✨ Features

- preserve authored data-testid verbatim and modernize E2E tests (testing) ([d45a3b9](https://codeberg.org/tjdavid/coralite/commit/d45a3b9340866690f17688f889de103de85e01fd))
- add interactive prompts and error code filtering for check and fix (cli) ([dddeade](https://codeberg.org/tjdavid/coralite/commit/dddeadef919d7355c114d4afc47fec0ac8579ca2))
- add error code and status filtering to check and fix commands (cli) ([063e032](https://codeberg.org/tjdavid/coralite/commit/063e032711a3876da5f62345627f8bc00962eed9))

### 🐛 Bug Fixes

- boolean custom attributes receive boolean binding semantics ([0f140f3](https://codeberg.org/tjdavid/coralite/commit/0f140f3593f0e37bbab8084dcb8d4509feda600c))
- stop DOM-node assertion OOM loop and bound the unit runner (tests) ([bdcb7b7](https://codeberg.org/tjdavid/coralite/commit/bdcb7b727260bf17524ba4ca387847282e30511c))
- store live node references in computed slot _originalNodes (element) ([cd88f58](https://codeberg.org/tjdavid/coralite/commit/cd88f584be8ea4170c100fa6d9003b805106e6e6))
- validate and invalidate stale own-slot cache in _getOwnSlots() ([2926bc5](https://codeberg.org/tjdavid/coralite/commit/2926bc5e187ee880119f6c53f69ceab424a247bc))
- support dynamic import attributes in module linker and silence esbuild warning (compiler) ([3ed7cd3](https://codeberg.org/tjdavid/coralite/commit/3ed7cd304fc122bd4b4a0d0390af7d569ba11991))
- component discovery in coralite validator ([66f7744](https://codeberg.org/tjdavid/coralite/commit/66f77441618d42616ba3f3509961b2831a633363))
- prevent template literals from bypassing ref selector fallback (validator) ([9d3e562](https://codeberg.org/tjdavid/coralite/commit/9d3e562e71f62256fbbe70486a878208d5061446))
- resolve CORALITE-W401 & CORALITE-W402 fixable discrepancy in component fixer ([f00b9d6](https://codeberg.org/tjdavid/coralite/commit/f00b9d6acaece3e6addaecbb65b7f8faa9a9a59f))

### ⚡ Performance Improvements

- optimize setItem and deleteItem performance (collection) ([5f0ecb2](https://codeberg.org/tjdavid/coralite/commit/5f0ecb24b1ff1cdecf5d98cec7f0590c3af4dc7c))

### 🎨 Styles

- fix linting and formatting errors ([6b9d471](https://codeberg.org/tjdavid/coralite/commit/6b9d4714edf2500df84bacb29b10f83eb9236919))

### ♻️ Code Refactoring

- simplify report summary aggregation and configure dev type resolution (cli) ([d1c4e52](https://codeberg.org/tjdavid/coralite/commit/d1c4e52c9f861c76e4b85e16185feec87025f1d5))
- align Coralite shortcuts and architectural contracts ([6a8a9dc](https://codeberg.org/tjdavid/coralite/commit/6a8a9dca2c3ef6cfb307699a51bf0b5bd25f8a5b))

### ✅ Tests

- backfill high-value coverage gaps (FACE, CLI, SRI, CSP, attributes) (coralite) ([0297c01](https://codeberg.org/tjdavid/coralite/commit/0297c01c89e3a0acec77e3e537e368a60df2ff20))
- consolidate core element specs and backfill CSP/ScriptManager/attribute coverage gaps (coralite) ([a751891](https://codeberg.org/tjdavid/coralite/commit/a751891505c129a85d04fef12a397bb5a6661688))
- consolidate script-manager, parse, and ISR specs (coralite) ([5e57f67](https://codeberg.org/tjdavid/coralite/commit/5e57f6714fdbe0e06475aaa137bc088bceee4612))
- deduplicate attributes validation tests across spec files (coralite) ([2000a1d](https://codeberg.org/tjdavid/coralite/commit/2000a1df8b68a344e8dc6441d5c63f9ec756ab84))
- consolidate plugin and CSP specs — remove mirrored/duplicate tests (coralite) ([dc6efc1](https://codeberg.org/tjdavid/coralite/commit/dc6efc12f7a235d3925dea8704e86624c282ec97))
- fix test hygiene — isolate tmp dirs, remove node_modules pollution, relocate benchmark specs (coralite) ([134d798](https://codeberg.org/tjdavid/coralite/commit/134d798ddd509c76e96c2693633dff0757bbcbf6))
- consolidate -coverage spec files into primary specs (coralite) ([ce14ea4](https://codeberg.org/tjdavid/coralite/commit/ce14ea4d1148de9be6a01cc9e029cd253b23a9d9))

### 📦 Build System

- transition build:lib to esbuild.config.js and update CLI imports (coralite) ([12dff41](https://codeberg.org/tjdavid/coralite/commit/12dff41548c5e3892a10f8a21e088af28d2fbbb8))


## v1.0.0-rc.3

> Comparing `coralite-v1.0.0-rc.2` to `HEAD`

**Summary:** 46 commits

### ✨ Features

- validate components by file name or directory ([7510a97](https://codeberg.org/tjdavid/coralite/commit/7510a973c8ef5180a793f27c9a82f1f573d5aaa7))
- align verification scripts & AST validator with API contracts (validator) ([a721c19](https://codeberg.org/tjdavid/coralite/commit/a721c19751835e124835f3f773ad95aca068bb14))
- SSR page-level fault isolation and component error boundaries ([bdade81](https://codeberg.org/tjdavid/coralite/commit/bdade813097eda6e425558231c2daf0c038ae3c9))
- implement updateComplete render completion contract ([db19e06](https://codeberg.org/tjdavid/coralite/commit/db19e06227d445f6462032fa9926e5214d7917cf))
- evolve Light DOM 2.0 slot layout inertia (styles) ([276720a](https://codeberg.org/tjdavid/coralite/commit/276720aa02adc18f49cd484fcf81d40ad7957b5d))
- add Form-Associated Custom Elements (FACE) support (coralite) ([3bd54b0](https://codeberg.org/tjdavid/coralite/commit/3bd54b094ba4aae0959eb5e8df8ad0c7426a659a))
- implement concurrent page rendering in build pipeline (renderer) ([10e8b52](https://codeberg.org/tjdavid/coralite/commit/10e8b52eae93d1aed557bccd951ee929cf3caed8))
- complete server-client DOM and runtime parity (server) ([0469634](https://codeberg.org/tjdavid/coralite/commit/0469634ce8732224c17fca7499e42a5bb85a4426))
- establish coralite/utils/server subpath and harden DOM prototype against pollution (utils) ([30fd614](https://codeberg.org/tjdavid/coralite/commit/30fd614100e2d558aeab2925dbca86670f1602f2))
- enrich defineComponent with JSDoc generics and harden client module bundler imports (types) ([02c0602](https://codeberg.org/tjdavid/coralite/commit/02c0602459168dfe2e3905ed5217c1b94ffadd84))
- achieve 100% W3C Context Protocol spec compliance (context) ([9d0fb67](https://codeberg.org/tjdavid/coralite/commit/9d0fb67658b7b8e63c3541a6c6aa5b98b205128f))
- restrict DOM prototype patching to dev/test modes (client-runtime) ([1d7852b](https://codeberg.org/tjdavid/coralite/commit/1d7852bf14fac1b4a8bb8e147e7b57f0461aef55))
- implement W3C Web Components Context Protocol (provide / consume) (core) ([7aaf297](https://codeberg.org/tjdavid/coralite/commit/7aaf2972a6b9b6994afe27b9c6ed1f3e68d23ddb))
- add slots helper to client() and getters context ([ab75d0e](https://codeberg.org/tjdavid/coralite/commit/ab75d0e9592ddf7896ce3f4bf80534c8325b08d6))
- expand getters context to include root and refs ([d67faec](https://codeberg.org/tjdavid/coralite/commit/d67faecd0287a45969d340a4bdb1e74f599433f6))
- implement hybrid attribute reflection strategy and host property accessors (core) ([ba232db](https://codeberg.org/tjdavid/coralite/commit/ba232db53a0d4eb50ef6263844d66a7579b44393))

### 🐛 Bug Fixes

- dynamic key observation, and slot reconciliation (core) ([0740b4f](https://codeberg.org/tjdavid/coralite/commit/0740b4fe9b14858e188c7a32e36ff2c363b630c3))
- map virtual modules to physical source files in esbuild error reporting (script-manager) ([c766a27](https://codeberg.org/tjdavid/coralite/commit/c766a27bff593c995f42714df667de6598e6156b))
- calibrate benchmark harness integrity and regression gate (benchmarks) ([1167bd7](https://codeberg.org/tjdavid/coralite/commit/1167bd720355104f2b6cf24ff402ac3ce0a84d91))
- prevent unbounded heap accumulation in outputFiles and SRI cache (renderer) ([90b8d64](https://codeberg.org/tjdavid/coralite/commit/90b8d6496eff592a00eddfb63b249edf2de6f139))
- fix reconnection slot observers & reparenting lifecycle (coralite-element) ([069c5d7](https://codeberg.org/tjdavid/coralite/commit/069c5d739b08800876197a8e68c5d86f6540442a))
- emit type declarations for coralite/utils/client subpath (coralite) ([f8724fa](https://codeberg.org/tjdavid/coralite/commit/f8724faa150fd854525f0029a67d9f4417628bb2))
- harden server-client DOM parity and environment contracts (dom) ([1be3e6d](https://codeberg.org/tjdavid/coralite/commit/1be3e6d4f7935126a65f0dc4ceeea8a7ccebae87))
- eliminate client double-transformation on computed slot hydration (slots) ([d03b7a5](https://codeberg.org/tjdavid/coralite/commit/d03b7a5ee641a9bcda8fa3fcad14468d2d1052b5))
- harden observer reactivity loop protection (runtime) ([1e7c9da](https://codeberg.org/tjdavid/coralite/commit/1e7c9da553286be45162cf3903c6da90f6022590))
- eliminate dead async getter dependency tracking in _createReactiveProxy and ObserverRecord (coralite) ([09d0df9](https://codeberg.org/tjdavid/coralite/commit/09d0df952110af1a6012135f4a5ed8406cdf89a0))
- decouple shared render version locks (coralite-element) ([573bdd5](https://codeberg.org/tjdavid/coralite/commit/573bdd5b6351b4a4d7973853b8b7c6a5873b00fe))
- preserve and format core ARIA state attributes (aria) ([0ef6720](https://codeberg.org/tjdavid/coralite/commit/0ef6720e2b7185443415504bf09c76475eee8524))
- fix npmjs authentication and package publishing (release) ([e9db57a](https://codeberg.org/tjdavid/coralite/commit/e9db57a6e7fcd8c35f5cfca2fa57d7ed1670260d))

### ⚡ Performance Improvements

- replace per-render and per-slot Symbol versions with integer counters (runtime) ([92d6e82](https://codeberg.org/tjdavid/coralite/commit/92d6e82698eab32d99e5a39026556d86c553fb85))
- memoize kebabToCamel and camelToKebab string conversions ([9d1f57d](https://codeberg.org/tjdavid/coralite/commit/9d1f57d1817419d9b6f63717fd1b0466e38644a7))
- eliminate per-evaluation slots proxy and getter context allocations ([9f2c144](https://codeberg.org/tjdavid/coralite/commit/9f2c1449395d947e4a51c31ecb5e81062c5ce8f9))
- precalculate template metadata and optimize DOM updates (hydration) ([a0b6510](https://codeberg.org/tjdavid/coralite/commit/a0b6510285f3053d77cc17eebf916ea31e10921e))

### ♻️ Code Refactoring

- canonicalize FACE context API to onForm* hooks & live getters (coralite) ([c3bfdb2](https://codeberg.org/tjdavid/coralite/commit/c3bfdb2c15cb7058c2ab0689760176eb48d21d29))
- decompose createComponentDefinition into private helpers (coralite) ([01f06d7](https://codeberg.org/tjdavid/coralite/commit/01f06d7202a0b86395bdbf39a0d6817f476784e4))
- deduplicate _createReactiveProxy internal machinery (runtime) ([d001a54](https://codeberg.org/tjdavid/coralite/commit/d001a5435dc82c237a11387e7c9341e00a429d14))
- decompose validateComponentSource into modular passes (validator) ([ddc3d41](https://codeberg.org/tjdavid/coralite/commit/ddc3d41092103c19eca73233acdefa0d07d6bbf2))
- dry context value accessors and deduplicate ref and kebab helpers (context) ([adf9684](https://codeberg.org/tjdavid/coralite/commit/adf968479ed38240a78a3fa5aaf8730878d712c1))
- consolidate W3C Context Protocol helpers across SSR, script manager, and client runtime ([af517f3](https://codeberg.org/tjdavid/coralite/commit/af517f372141e4812b0b6502733aa2e83170cdaa))
- dry isContextMap helper and harmonize hasProvideEntries (context) ([abb192b](https://codeberg.org/tjdavid/coralite/commit/abb192bf1ec4f7313e928a7e9d8b0bbdd8b54f00))
- unify getters to single context argument ({ state, root, refs, signal }) (core) ([bb650b0](https://codeberg.org/tjdavid/coralite/commit/bb650b0521f28f7a6b753b93e5643023ec9a4cbc))

### ✅ Tests

- add comprehensive E2E test coverage and bundler alignment for W3C Context Protocol (context) ([692b861](https://codeberg.org/tjdavid/coralite/commit/692b861c15533032eade1d3cb11640b6d16e69f8))

### 🧹 Chores

- Make coralite.js executable ([f248b02](https://codeberg.org/tjdavid/coralite/commit/f248b024a893b728d4ec57f7632a4e8c813f53c3))
- update Node.js engine requirements across packages ([5c2c714](https://codeberg.org/tjdavid/coralite/commit/5c2c714ab11c7a6756ec0ab12a36291b9bf72b3c))
- bump minimum required Node.js version to 22.0.0 (deps) ([d4405ad](https://codeberg.org/tjdavid/coralite/commit/d4405adadd20eff63c6a93b057a3eee3b075c79a))
- Update Coralite performance metrics and results (benchmarks) ([b98d612](https://codeberg.org/tjdavid/coralite/commit/b98d61249ec8b8d43b900c6fc3eb76cceccae8cf))


## v1.0.0-rc.2

> Comparing `coralite-v1.0.0-rc.1` to `HEAD`

**Summary:** 11 commits, 1 pull request

### ✨ Features

- extend native HTML boolean attributes (43 total) & aria-* auto-remove in templates ([2a3036e](https://codeberg.org/tjdavid/coralite/commit/2a3036e2af054d7e83c3edeb03420e1532445df7))

### 🐛 Bug Fixes

- replace polynomial regex with linear template block scanner (component-fixer) ([06802bd](https://codeberg.org/tjdavid/coralite/commit/06802bd36f2bb2d1a4f48d8489fbccf7ec1342ab))
- replace polynomial regex with AST-based import analysis (plugin-fixer) ([658cc75](https://codeberg.org/tjdavid/coralite/commit/658cc754054c3cadb7afc49f18f7e0f76887c890))
- fix polynomial ReDoS in E201 diagnostic parsing (component-fixer) ([f33efb4](https://codeberg.org/tjdavid/coralite/commit/f33efb40f29c18e64c48e6efdaab91a69e4288bf))
- fix polynomial ReDoS in HTML comment stripping (page-validator) ([bee1823](https://codeberg.org/tjdavid/coralite/commit/bee18237838b9b9c760f06f144847e8169915b6c))
- fix polynomial ReDoS in style comment stripping (component-validator) ([fd5d19d](https://codeberg.org/tjdavid/coralite/commit/fd5d19dcf7f7af3080edb047b853e70e82541990))
- XSS in error overlay and improve WCAG AA contrast ([c937d35](https://codeberg.org/tjdavid/coralite/commit/c937d35899f883c7fc9b98d7a270877eb446e533))

### ⚡ Performance Improvements

- replace blocking readFileSync with async readFile in CLI auto-fixers ([f629341](https://codeberg.org/tjdavid/coralite/commit/f62934143236b163a37416e2ebc931ee5c50e218))
- replace inline Array lookups with Set constants (validator) ([ed2d978](https://codeberg.org/tjdavid/coralite/commit/ed2d97813cedfd0d0ee1485e4112d84ee87cc168))
- replace inline array lookups with Set constants (page-validator) ([6ff6875](https://codeberg.org/tjdavid/coralite/commit/6ff6875f8e17808d25e0c9cabdded2f7b27b66ac))

### ♻️ Code Refactoring

- centralize linear-time scanning utilities (#122, #121, #115) (utils) ([#122](https://codeberg.org/tjdavid/coralite/pulls/122)) ([53803e6](https://codeberg.org/tjdavid/coralite/commit/53803e6730cef1e923258bc50dfc6275318198d9))

### 🔗 Pull Requests

- [#122](https://codeberg.org/tjdavid/coralite/pull/122)


## v1.0.0-rc.1

> Comparing `coralite-v1.0.0-rc.0` to `HEAD`

**Summary:** 22 commits

### ✨ Features

- Improve DOM reactivity and ref handling in Coralite ([d5e7bea](https://codeberg.org/tjdavid/coralite/commit/d5e7bea143a544bcab470a7d3cb06f3eaf0e8a96))
- enhance statistical power and suite merging (benchmarks) ([4a35f11](https://codeberg.org/tjdavid/coralite/commit/4a35f111bdaeb9229548d5b7437628ce260c03a6))
- dual-scope partitioning for slotted content styling (style) ([ff02fbb](https://codeberg.org/tjdavid/coralite/commit/ff02fbb5c9c1fdec54e77b01226210c7977cf085))
- implement Fragment-Op Renderer fast path for SSR ([5457a49](https://codeberg.org/tjdavid/coralite/commit/5457a49e67ec07bbcc503f3b722d68c304e5d721))
- harden getAST caching, JSDoc contract and clearASTCache utility ([3640b2f](https://codeberg.org/tjdavid/coralite/commit/3640b2fc9eaf208f7b0e29e68819fcb03b8c53f2))
- Implement conditional imports for development/production build paths (coralite) ([f354c88](https://codeberg.org/tjdavid/coralite/commit/f354c88425d04e0812e68c440ae3d41a2e18f1ba))

### 🐛 Bug Fixes

- resolve dom-reactivity benchmark crash, harden harness, and update baselines (benchmarks) ([f321945](https://codeberg.org/tjdavid/coralite/commit/f321945206811308040df5cb6c4bd79ad56c269b))
- strip test attributes in production and streamline create-coralite e2e (testing) ([618c55f](https://codeberg.org/tjdavid/coralite/commit/618c55fca54c097f8b21b697042a4005a25e781d))
- handle non-array plugins configuration across monorepo ([287e8f1](https://codeberg.org/tjdavid/coralite/commit/287e8f16359d57efbae3e4dfc422570195e2e28a))
- track inlined component styles via Set registry (runtime) ([2436b07](https://codeberg.org/tjdavid/coralite/commit/2436b072888d459f8dda0cfd09170bb1526bd836))
- update @scope donut boundary to :scope [data-cid] (coralite) ([e9a1c1c](https://codeberg.org/tjdavid/coralite/commit/e9a1c1c6d54ada63a260314ca5ea6bb6a8345c80))
- Refactor publishing workflows for npm and Codeberg (ci) ([120bdb2](https://codeberg.org/tjdavid/coralite/commit/120bdb2dc77b05e85e33ae80dae1ef92eb65e6bc))

### ⚡ Performance Improvements

- pre-compile binding tokens and fast-path single-token updates (element) ([7838ba3](https://codeberg.org/tjdavid/coralite/commit/7838ba3aa3fd6a231f4f74dd89e5706122f79f66))
- optimize state proxy set trap and slot observer tracking (coralite-element) ([255d587](https://codeberg.org/tjdavid/coralite/commit/255d5875533bb9fdb231bf2a5378bc6a62f14247))
- optimize bulk DOM row creation (benchmarks) ([4b4a7af](https://codeberg.org/tjdavid/coralite/commit/4b4a7afcde80b2b627aa286e90089d09d551e2f1))
- use surgical clear in coralite reactivity app (benchmarks) ([fe65700](https://codeberg.org/tjdavid/coralite/commit/fe65700666a6d7f16aa9ffe884a0bbb7764ceab3))
- de-allocate observer flush using O(1) double-buffer pointer swap (observer) ([d2a6e04](https://codeberg.org/tjdavid/coralite/commit/d2a6e0454460c61f9c9857f95cdf8c3f64f1fded))
- eliminate proxy allocation churn on array item reads (core) ([64e424d](https://codeberg.org/tjdavid/coralite/commit/64e424d581c9533ae9fbaa8dff5b2d88b35bf519))
- unify reactive microtask batching and add _needsDOMUpdate fast-path ([68960c3](https://codeberg.org/tjdavid/coralite/commit/68960c3391ce15fc9b4e908af05ae0725fd572dc))
- optimize cold-start parsing and queue scoping (renderer) ([1e434a2](https://codeberg.org/tjdavid/coralite/commit/1e434a2c581efb06c719a4496cde8c3b1bd25fc1))
- optimize isEmptyFunction with character scan (script-manager) ([8335f41](https://codeberg.org/tjdavid/coralite/commit/8335f41f8a2b59c9e2a419e6581518df0abe5ea6))

### ♻️ Code Refactoring

- Remove unnecessary @ts-ignore annotations in coralite.js ([c75d279](https://codeberg.org/tjdavid/coralite/commit/c75d279dd5381d467a8b7cffb912b7e925e2ce1e))


## v1.0.0-rc.0

> Comparing `coralite-v0.47.1` to `HEAD`

**Summary:** 78 commits

### ✨ Features

- add dedicated publish tool and simplify CI workflows (release) ([6e316e4](https://codeberg.org/tjdavid/coralite/commit/6e316e4599dea3cafac354fea32d66f7f525be50))
- add inert containers, slot transformations, and CLI config support (validator) ([a2c7c93](https://codeberg.org/tjdavid/coralite/commit/a2c7c9321a7d82c8e2408976df62714232dc6dd2))
- update CLI options, branch policies & RC workflow (coralite-release) ([b49842b](https://codeberg.org/tjdavid/coralite/commit/b49842baf62e0f97f6b5eeef77e108bf27be7f40))
- integrate semver engine, smart rc alias, and stable tag baseline resolution (release) ([c6a9801](https://codeberg.org/tjdavid/coralite/commit/c6a98010fc56717916014a1c182790a1c1c25677))
- enforce onError as strict function and clean up warning prefixes ([de95da6](https://codeberg.org/tjdavid/coralite/commit/de95da69f8f2f00ea1d7c40ffc548cd9418cb815))
- Improve validation logic, type safety, and CLI contracts (coralite) ([1df611c](https://codeberg.org/tjdavid/coralite/commit/1df611c0a20d8036432812f4d0a272333dc0cb14))
- Improve CSS handling resilience and atomic style evaluation ([6ed25d9](https://codeberg.org/tjdavid/coralite/commit/6ed25d99f043144455a17eeaa1428f9182ae8328))
- integrate check and fix subcommands (coralite-scripts) ([7efba81](https://codeberg.org/tjdavid/coralite/commit/7efba816dd320982421a01f29519f0b975a44c39))
- Unify error and diagnostic routing across components (coralite) ([4291017](https://codeberg.org/tjdavid/coralite/commit/42910179fe559e5cc3cd95c9b8768adc3c6320ca))
- implement CORALITE-E105 diagnostic, errors coverage, and website component modernization ([a313bf7](https://codeberg.org/tjdavid/coralite/commit/a313bf756cc2611810d8f083cb01b331f037eecb))
- make state.errors deeply reactive via nested proxy ([f5cbda7](https://codeberg.org/tjdavid/coralite/commit/f5cbda79edb8255bcf7c1af205b28770e39cb0f6))
- add automated regression checking and fast CI runner (benchmarks) ([3c5059e](https://codeberg.org/tjdavid/coralite/commit/3c5059ed32f5d9f19595b4c33d8b9264349ae1a0))
- implement AST ref determinism verification (CORALITE-W204) ([2125c86](https://codeberg.org/tjdavid/coralite/commit/2125c8691e7104de9ba2991561028f2d0e0a68fd))
- add Suite 5 stress-lifecycle benchmark suite (bench) ([2418247](https://codeberg.org/tjdavid/coralite/commit/241824760eaddbf7bb212a2eb2f3f826f0b29195))
- add Svelte 5, Suite 5 stress workloads, and CI regression gates (benchmarks) ([a3cf883](https://codeberg.org/tjdavid/coralite/commit/a3cf883c7a91df100e4196d57c9308a31d500508))
- add check, fix, and init-agent commands (cli) ([0837e6d](https://codeberg.org/tjdavid/coralite/commit/0837e6d15ddeed811dc47e3c1aba7a91730d9bbe))
- implement static page validator for component schemas and encapsulation ([0617491](https://codeberg.org/tjdavid/coralite/commit/061749146b5bfa074ee409f42eeea90c469a227f))
- implement SSR throughput suite and port internal engine micro-benchmarks to mitata (benchmarks) ([4c386e0](https://codeberg.org/tjdavid/coralite/commit/4c386e023fc4c458b5add9b80fa4bb1ff5575732))
- standardize CORALITE-P diagnostic codes and add plugin-fixer AST engine (plugin-validator) ([06918a4](https://codeberg.org/tjdavid/coralite/commit/06918a4ae1ddbf68cb03645f89f404bf39a5e8e5))
- implement bundle size & client hydration benchmark suite (benchmarks) ([b1dd00c](https://codeberg.org/tjdavid/coralite/commit/b1dd00cc2606d522fbda18a1a27048729e071ad3))
- add 1k and 10k row DOM reactivity benchmark suite (benchmarks) ([5c208b6](https://codeberg.org/tjdavid/coralite/commit/5c208b64867705b10e281b9f333ec823ed08d4a6))
- update JSDoc type contracts and fix action tests (diagnostics) ([957ad8a](https://codeberg.org/tjdavid/coralite/commit/957ad8a364421df619d86ac8e26f4a843df461f8))
- set up foundation for benchmark suite (benchmarks) ([540aaca](https://codeberg.org/tjdavid/coralite/commit/540aaca5e99b5a14d0b1a9e1441cc3782db841b2))
- preserve shared top-level imports and bound template fixes (component-fixer) ([b56ce6b](https://codeberg.org/tjdavid/coralite/commit/b56ce6b7c6a9ad173800ab2a58fdc88257d67cf9))
- enhance component validator diagnostics and import tracking (coralite) ([c12cb4b](https://codeberg.org/tjdavid/coralite/commit/c12cb4b49503bde74838fa6b840078b5997a8df2))
- implement JSDoc type contracts and diagnostic formatters (diagnostics) ([5eccc4d](https://codeberg.org/tjdavid/coralite/commit/5eccc4dfa8ed7f82dae1cf6672385f13dcd0c4b5))
- add safe AST component-fixer engine and CLI --fix flags (component-validator) ([86aaadf](https://codeberg.org/tjdavid/coralite/commit/86aaadff66876544988813a0e6569fbfa441bb44))
- enhance component validator static AST analysis (coralite) ([d3e0e9a](https://codeberg.org/tjdavid/coralite/commit/d3e0e9a078dde62eb7b888a51ca66ecd88518171))
- add deep static AST diagnostics and defensive getters (validator) ([19667da](https://codeberg.org/tjdavid/coralite/commit/19667daa58da1a4d211ef32d89719f830ccdf35f))
- add JSDoc typedefs and diagnostics report formatter (diagnostics) ([0cc0ece](https://codeberg.org/tjdavid/coralite/commit/0cc0ece19dbec680d10d1b226732039fc7631ef5))
- make state.errors reactive and update component validator ([34c8451](https://codeberg.org/tjdavid/coralite/commit/34c845108910c6e29397e42c5a5492b18286d047))
- implement graceful attribute validation (state.errors & error_* tokens) ([eb03aaf](https://codeberg.org/tjdavid/coralite/commit/eb03aaf9a07d5ae8fa75347d0183d43a186340df))
- add scoped CSS component fixtures and harness page ([a6b9951](https://codeberg.org/tjdavid/coralite/commit/a6b9951f2052fef391f09d59daf8eeff8cdf0dfd))
- add native @scope donut boundary generation (style) ([4775bc3](https://codeberg.org/tjdavid/coralite/commit/4775bc34e80f423d584fb0b24d1e0c9725e36cfb))
- add modern selector primitives to component CSS (style) ([8200bc8](https://codeberg.org/tjdavid/coralite/commit/8200bc84297b7b2a060ac22252edeb8f1604267e))
- tame scoped CSS specificity with :where() and @layer components (css) ([589a65c](https://codeberg.org/tjdavid/coralite/commit/589a65cc1619e927746493ecb9371af9e9f95dcb))
- attribute validation and reactive proxy features (coralite) ([f8371f9](https://codeberg.org/tjdavid/coralite/commit/f8371f9eab164fc9dfa9e5dfd71b911ae476f42c))
- implement :host and :host-context() selector transforms (style) ([b855915](https://codeberg.org/tjdavid/coralite/commit/b85591526d3bc791eda01136cec579b456607723))
- custom element tag-based style scoping (styling) ([0c1a9b3](https://codeberg.org/tjdavid/coralite/commit/0c1a9b3929eb697888f2394b730e1418b894f3d2))
- add native reactive style block to component definitions ([e285b5d](https://codeberg.org/tjdavid/coralite/commit/e285b5d2e99b9c815d42f9dab07f3016584e1c76))
- component attribute pipeline, emit helper, and DOM attribute filtering ([7514cbb](https://codeberg.org/tjdavid/coralite/commit/7514cbba0c5ea99bcfb8545bc058e7682a38c3e8))
- implement custom synchronous attribute validate feature ([f895df6](https://codeberg.org/tjdavid/coralite/commit/f895df60975694e4f82527026108e4dd889d0fec))
- add synchronous transform pipeline for component attributes (attributes) ([5cfeca3](https://codeberg.org/tjdavid/coralite/commit/5cfeca380ac1c8538d7b3803408a2724cdcafa22))
- add required component attribute validation (attributes) ([f756128](https://codeberg.org/tjdavid/coralite/commit/f756128ebc7b53debf3d31a01f34dd9105cc28c2))
- add built-in emit helper to component script context ([6e490fd](https://codeberg.org/tjdavid/coralite/commit/6e490fd7eb9513eb8fbadb8c7396fe83ca2ee5c1))
- add component attribute values validation (coralite) ([0919c9b](https://codeberg.org/tjdavid/coralite/commit/0919c9b611eb2b238be73cd67e9908a1217de57d))

### 🐛 Bug Fixes

- remove unreferenced attribute declaration and verify configuration forwarding (website) ([1588870](https://codeberg.org/tjdavid/coralite/commit/1588870afd7faf3c1946d39649ed968acd3611fb))
- suppress W401 for getter dependencies & observer properties with exact coordinates (coralite) ([be97752](https://codeberg.org/tjdavid/coralite/commit/be97752990ab093e891e6424ee64e0ff5a3d1636))
- fix CORALITE-W402 false positives via precision ref selectors (component-validator) ([074a3c9](https://codeberg.org/tjdavid/coralite/commit/074a3c9d98d1bf3debf93eb83a81c4c5419fa3db))
- HTML component script line offsets and template ref lookup accuracy ([a9e229a](https://codeberg.org/tjdavid/coralite/commit/a9e229a489d151f7bb8cbd2810c7f97b6f4d4319))
- page reporting, cli formatting & domain validation schemas ([4e89412](https://codeberg.org/tjdavid/coralite/commit/4e894125cefbc503b24c9de0dc25d9955b6df673))
- guard path resolution against non-string config props (coralite-scripts) ([1c91829](https://codeberg.org/tjdavid/coralite/commit/1c91829f3c7233751828474b9de69a24974502d9))
- harden component attribute pipeline and transform semantics (coralite) ([b4ad1a4](https://codeberg.org/tjdavid/coralite/commit/b4ad1a43a3160bc9c2a7ef54b6fc896ac41fbe48))
- resolvePath fallback and plugin fixableCount calculation (cli) ([df18adb](https://codeberg.org/tjdavid/coralite/commit/df18adb75a360cd438032fbb10b7e1806988bc27))
- benchmark suite accuracy, security, and CLI validation ([6105733](https://codeberg.org/tjdavid/coralite/commit/610573347d849208127e2acd99501a7cfdc5109f))
- SSR validation warning refinements ([99df35a](https://codeberg.org/tjdavid/coralite/commit/99df35ac898540c786d34e732fb7cbb47f580242))
- SSR validation error leakage across client component instances ([3ceda31](https://codeberg.org/tjdavid/coralite/commit/3ceda317d30e4615da94d0696e3b7dee6fbd3093))
- imperative boundary, late :host ordering, and stylesheet assembly ([0cf5049](https://codeberg.org/tjdavid/coralite/commit/0cf5049a3d0ce3edae57dad97d3b986bb8a550da))
- consolidate c-token styles and remove display: contents (style) ([75a96f6](https://codeberg.org/tjdavid/coralite/commit/75a96f635782908be1f852c90c58f84837536b5f))
- CSS scoping engine (:host unwrapping & descendant scoping) ([ae2a3f5](https://codeberg.org/tjdavid/coralite/commit/ae2a3f5ea9bb2fcdb12f03abe05957b69d152e5e))

### ⚡ Performance Improvements

- optimize directory validation with async file I/O (validator) ([b370150](https://codeberg.org/tjdavid/coralite/commit/b3701500aed76853800c11b2c9b045918fe2360d))
- optimize DOM ref traversal and remove Array allocations ([57e929f](https://codeberg.org/tjdavid/coralite/commit/57e929f8cf2ec6ff225ffbf983627406365ee3e3))
- replace synchronous fs methods with async fs/promises in plugin-validator (coralite) ([ecb7068](https://codeberg.org/tjdavid/coralite/commit/ecb70686b47d11d9834cc1df0cb91462d4c2f797))
- optimize selector pseudo-node traversals in transformCss ([f17f1af](https://codeberg.org/tjdavid/coralite/commit/f17f1afc8dc4bfdf9212098e1cc41e247eb31199))

### 📚 Documentation

- overhaul plugin architecture to use Two-Phase Curried Context ([7214560](https://codeberg.org/tjdavid/coralite/commit/7214560500f27abda91c55df72178b63177c56df))
- documentation with reactive styling and slot features (coralite) ([fd65f2f](https://codeberg.org/tjdavid/coralite/commit/fd65f2f2dda59284c693793091d1a4f42ebdd4f2))
- Improve CSS scoping documentation and update user-card component (coralite) ([9789089](https://codeberg.org/tjdavid/coralite/commit/97890890bc8114e63e14a930cc813a1de37f29c9))

### ♻️ Code Refactoring

- extract attribute and DOM utilities from coralite-element (coralite) ([31427a8](https://codeberg.org/tjdavid/coralite/commit/31427a8a574564f04f8e9aec14e73b25a34f8020))
- extract attribute and dom utilities into dedicated modules ([1dddb42](https://codeberg.org/tjdavid/coralite/commit/1dddb42ff1c34f0bae2f1e385af5ec84577b20b0))
- rename compileAllInstances to compileComponents ([97ebf54](https://codeberg.org/tjdavid/coralite/commit/97ebf54f5fb64fb7cc5c75386739158724170335))
- Harden reactive error state proxy (coralite-element) ([50a33e5](https://codeberg.org/tjdavid/coralite/commit/50a33e533ca2929d1bd44d3ef92fcf13fa74c2a2))
- deduplicate executeAttributeValidator and enforce transform return semantics (coralite) ([d7e01c7](https://codeberg.org/tjdavid/coralite/commit/d7e01c7231fd07d8ad8f852f3263dc08cf1618e2))
- dedupe executeAttributeValidator and normalize errors (attributes) ([42c4d6b](https://codeberg.org/tjdavid/coralite/commit/42c4d6b1acfad36260e974e40c800d78313208e5))

### ✅ Tests

- add scoped styles Playwright E2E test suite (coralite) ([e85cf33](https://codeberg.org/tjdavid/coralite/commit/e85cf33bc4e95438a2a93bf38b0af243820e2a32))
- add unit tests for late :host ordering, stylesheet consolidation, and imperative boundary stamping (coralite) ([e456b64](https://codeberg.org/tjdavid/coralite/commit/e456b64fbcd3b90b5a890f300779a8628317170c))
- consolidate and modularize e2e test suite (e2e) ([a75a5e8](https://codeberg.org/tjdavid/coralite/commit/a75a5e897880a80629b91efec4f1f9b0c8f97dfe))

### 🧹 Chores

- Remove unnecessary llms copy step from package.json build scripts (packages/coralite) ([76a10dd](https://codeberg.org/tjdavid/coralite/commit/76a10ddf478cb20ff4f578ba4043b191fdca51f0))

### 🔨 Other Changes

- docs and ssr: sync attribute docs and refine ssr validation warnings ([144db9c](https://codeberg.org/tjdavid/coralite/commit/144db9c6143df3510391bb241b647c57b3cb1143))


## v0.47.1

> Comparing `coralite-v0.47.0` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- direct slot forwarding (<slot slot="...">) in Light DOM reconciliation ([95fb60a](https://codeberg.org/tjdavid/coralite/commit/95fb60a48268a8d74a9595f1fe24410b8e144a10))


## v0.47.0

> Comparing `coralite-v0.46.3` to `HEAD`

**Summary:** 3 commits

### ✨ Features

- implement native reactive slot context (slots) ([3211022](https://codeberg.org/tjdavid/coralite/commit/3211022f196ceaebac5dbb20223d6c79aa0dad20))

### ⚡ Performance Improvements

- cache ownKeys in testing.refs proxy (coralite) ([313ee50](https://codeberg.org/tjdavid/coralite/commit/313ee5008a1e1798e3e517df02485940fc75c7b2))
- eliminate Array.from and closure allocations in _getOwnSlots ([4f68ffa](https://codeberg.org/tjdavid/coralite/commit/4f68ffad511f62b95f61072e4d5c898730baf9fa))


## v0.46.3

> Comparing `coralite-v0.46.2` to `HEAD`

**Summary:** 5 commits

### ✨ Features

- implement live Light DOM slot reconciliation in CoraliteElement ([29b9928](https://codeberg.org/tjdavid/coralite/commit/29b9928783b951a4aa3890bf29f09157ec1aa3a3))

### ♻️ Code Refactoring

- remove redundant comments in collection deleteItem (coralite) ([4b3cbe6](https://codeberg.org/tjdavid/coralite/commit/4b3cbe683596cfb860981d59aa0675a2e3cea2bd))
- use htmlparser2 and acorn in component-validator (validator) ([a112405](https://codeberg.org/tjdavid/coralite/commit/a112405e4b7b861f9cb30f76a512f23c53facc85))

### ✅ Tests

- add file read failure test for getHtmlFile and getHtmlFileSync ([a018b46](https://codeberg.org/tjdavid/coralite/commit/a018b46157121842f39b391835d364a4c9432b1a))
- add unit tests for cleanKeys helper (coralite) ([681e699](https://codeberg.org/tjdavid/coralite/commit/681e699bbc9e160dc85f05729a067f41bc080086))


## v0.46.2

> Comparing `coralite-v0.46.1` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- replace whitelist with lexical module-scope AST analysis (plugin-validator) ([9e30fe9](https://codeberg.org/tjdavid/coralite/commit/9e30fe9ce83b381f3e55deb3a64eb4b9e8ac0e68))
- detect serialization leaks and fix validate-plugins CLI import path (plugin-validator) ([501409e](https://codeberg.org/tjdavid/coralite/commit/501409e81b495d22686788777b222912eee574c4))


## v0.46.1

> Comparing `coralite-v0.46.0` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- invalidate incremental page builds on runtime and component chunk updates ([7316511](https://codeberg.org/tjdavid/coralite/commit/7316511083f2fb0eddad7f0e2a9ca5372174bab7))


## v0.46.0

> Comparing `coralite-v0.45.1` to `HEAD`

**Summary:** 6 commits

### ✨ Features

- implement automated asset injection & SRI management ([db39488](https://codeberg.org/tjdavid/coralite/commit/db39488f2a0491f4b9928ff4766650d951deac0f))
- implement CSP Level 2/3 best practices for injected scripts and styles (csp) ([314d35c](https://codeberg.org/tjdavid/coralite/commit/314d35c41153f089b644bd9d25852d2f01d16434))
- implement CSP Level 2/3 best practices for injected scripts and styles (csp) ([82fc397](https://codeberg.org/tjdavid/coralite/commit/82fc397b2aaf6ec2909a45bab38e9e13979a050b))

### 🐛 Bug Fixes

- prune empty inline sourcemaps from bundled chunks (coralite) ([5dedb16](https://codeberg.org/tjdavid/coralite/commit/5dedb16a208efd35e15c8de0916be981deae2647))
- sanitize meta-incompatible CSP directives (csp) ([a02290b](https://codeberg.org/tjdavid/coralite/commit/a02290b45a2b67626c61d95ac9199e8bb0e3f0f9))
- import map tag ordering and readiness script module attribute ([70e0c70](https://codeberg.org/tjdavid/coralite/commit/70e0c70a2d758cd3cbdab4cf40849f6ad5b2a80f))


## v0.45.1

> Comparing `coralite-v0.45.0` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- resolve slotted refs authored in parent templates (coralite) ([f7bc9e7](https://codeberg.org/tjdavid/coralite/commit/f7bc9e7348b2d54e37b2505859cbbee4145c3ac3))


## v0.45.0

> Comparing `coralite-v0.44.2` to `HEAD`

**Summary:** 5 commits

### ✨ Features

- Improve ref resolution in foreign custom elements and enhance encapsulation (coralite) ([4247371](https://codeberg.org/tjdavid/coralite/commit/424737128c566c7b9aba03c7e6b16b5caf11700f))
- make incremental build change detection optional ([d89048f](https://codeberg.org/tjdavid/coralite/commit/d89048fe8bceca75647b31dd785181903b286a10))

### 🐛 Bug Fixes

- component status reporting double-count and remove nested ternary ([7d8f2c3](https://codeberg.org/tjdavid/coralite/commit/7d8f2c3a4cb87ceaab0f7439c47a62701be219c4))
- ensure slot token reactivity with safe re-resolution (core) ([afbca30](https://codeberg.org/tjdavid/coralite/commit/afbca303d373ddbc1855f735473c2aee25eab7c5))

### ✅ Tests

- add nested refs E2E/unit tests ([ca060a0](https://codeberg.org/tjdavid/coralite/commit/ca060a03598808b936b9b6d27ec89a7665fba7ed))


## v0.44.2

> Comparing `coralite-v0.44.1` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- resolve component instance id collision and strictly scope refs ([9f5972b](https://codeberg.org/tjdavid/coralite/commit/9f5972bf81a0ddfb3e38c43a2a957ddf874f80c6))

### ⚡ Performance Improvements

- add slots performance benchmark and regression checks (benchmarks) ([2046863](https://codeberg.org/tjdavid/coralite/commit/2046863539595f13c7fd43bf4a4ad76f5204d0c2))


## v0.44.1

> Comparing `coralite-v0.44.0` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- fix nested slot ownership and projection (core) ([2b77fd2](https://codeberg.org/tjdavid/coralite/commit/2b77fd2b717868bae9ec7d45017736a710684d05))


## v0.44.0

> Comparing `coralite-v0.43.6` to `HEAD`

**Summary:** 5 commits

### 🐛 Bug Fixes

- filter custom element tags and add timeout fallback in waitForHydration (e2e) ([b7384e6](https://codeberg.org/tjdavid/coralite/commit/b7384e66a00358486ec4a29c77159ad34856bc6e))
- Wait for all custom elements to be fully defined during hydration (e2e) ([4ec5b87](https://codeberg.org/tjdavid/coralite/commit/4ec5b8775e04816caf6f4761c0e18d86d11879e9))
- scope component slots to host instance and isolate parser AST (coralite) ([dd5bb43](https://codeberg.org/tjdavid/coralite/commit/dd5bb4312c12c2987f16398713c0c7be7f0ef6d5))
- Add timeout wait in style behavior E2E tests (tests) ([1e5d8e1](https://codeberg.org/tjdavid/coralite/commit/1e5d8e14e68b30befebf373b80fb86a151c29172))

### ♻️ Code Refactoring

- remove explicit dependencies array fallback from defineComponent (coralite) ([9f34e3b](https://codeberg.org/tjdavid/coralite/commit/9f34e3bcbb08437e637dd10cedb5a6facb657c29))


## v0.43.6

> Comparing `coralite-v0.43.5` to `HEAD`

**Summary:** 2 commits

### ✨ Features

- Implement Unified Recursive Dependency Tracking ([a467259](https://codeberg.org/tjdavid/coralite/commit/a467259c36cdc3edb7c90e343bfb4052b4326e0f))

### ♻️ Code Refactoring

- extract ObserverRecord class into a dedicated file with JSDoc ([d86cca5](https://codeberg.org/tjdavid/coralite/commit/d86cca5e42eeb8f06326695751cff235c72e9403))


## v0.43.5

> Comparing `coralite-v0.43.4` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- ref resolution inside custom component slot projections (core) ([26896b1](https://codeberg.org/tjdavid/coralite/commit/26896b1ad59d70ca7c4828565106b150f197ba17))
- Improve regex robustness for symbol ignoring (component-validator) ([4474991](https://codeberg.org/tjdavid/coralite/commit/447499176ac5a9f5737e5f6efdf2a03fffa61ec9))

### ♻️ Code Refactoring

- mitigate ReDoS vulnerability by switching parsing to linear scan ([daa2a70](https://codeberg.org/tjdavid/coralite/commit/daa2a70e0114a4f7b4ab0f166904e7d8cb5962f5))


## v0.43.4

> Comparing `coralite-v0.43.3` to `HEAD`

**Summary:** 1 commit

### ✨ Features

- Enable reactive slot state observers (coralite) ([7d74ce0](https://codeberg.org/tjdavid/coralite/commit/7d74ce0bee205070847b66ec9cdf4befee6f402e))


## v0.43.3

> Comparing `coralite-v0.43.2` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- support server-side rendering and client-side dynamic updates of slotted tokens ([191c736](https://codeberg.org/tjdavid/coralite/commit/191c73605362a6e22215ac41ffa984f6a1059be9))


## v0.43.2

> Comparing `coralite-v0.43.1` to `HEAD`

**Summary:** 11 commits

### ✨ Features

- implement tree-shakable DevTools registry and update docs ([f5ff8a6](https://codeberg.org/tjdavid/coralite/commit/f5ff8a6c80c20bba848d6d269d1cfb356f8b5699))
- Enhance component validation metrics and strict failure reporting ([a1cb414](https://codeberg.org/tjdavid/coralite/commit/a1cb414c9ca900725f2f667cd4dd3e219a58e5df))
- Implement plugin validation CLI command and logic (plugins) ([960396b](https://codeberg.org/tjdavid/coralite/commit/960396bc865605ede1ef996d98a7ccd06a4b2774))
- Rename 'check' command to 'validate-components' for better clarity (coralite) ([12489fb](https://codeberg.org/tjdavid/coralite/commit/12489fb43616f1e28ed15ba9f8a4d2936a66ec06))
- Introduce detailed types for component analysis results (analyser) ([4be5837](https://codeberg.org/tjdavid/coralite/commit/4be58378faf563b5e7b31ae5ce2703d2e733c96e))
- add component code coverage analyser and check command (cli) ([cacbd08](https://codeberg.org/tjdavid/coralite/commit/cacbd08f80d3102ffcef8c9b56df06a943db5f33))

### 🐛 Bug Fixes

- hydration signaling for production environments ([5cd42d0](https://codeberg.org/tjdavid/coralite/commit/5cd42d0d5b55c0589ae78ad332c93d7bc01cae06))

### 📚 Documentation

- update README with detailed feature descriptions and improved clarity ([31868fe](https://codeberg.org/tjdavid/coralite/commit/31868fe9744839f5211c55e1276c42971151c8bf))

### ♻️ Code Refactoring

- standardize default server port to 3000 (server) ([cb1832c](https://codeberg.org/tjdavid/coralite/commit/cb1832c584033b18c08be740c6519cdef5b7396f))
- Switch component analysis to component validation ([1ade389](https://codeberg.org/tjdavid/coralite/commit/1ade3890ab2f2bdc12436d06b4191deff1012238))

### ✅ Tests

- update test server port to 3862 to prevent dev server conflict (scripts) ([c6f7d69](https://codeberg.org/tjdavid/coralite/commit/c6f7d69a006e46e603ba058b2818a484311d4b8c))


## v0.43.1

> Comparing `coralite-v0.43.0` to `HEAD`

**Summary:** 5 commits

### 🐛 Bug Fixes

- correct client parameter destructuring injection offset ([857aff4](https://codeberg.org/tjdavid/coralite/commit/857aff4fa1b0a3439a2930c168e2ce66396903a0))
- instanceId is injected during partial destructuring (coralite) ([01086d7](https://codeberg.org/tjdavid/coralite/commit/01086d72080b634b86014a5786530e08987111e6))
- data-testid is prefixed for imperatively created elements ([ecaeb5e](https://codeberg.org/tjdavid/coralite/commit/ecaeb5e2d516c45a789703536026481efd236b2a))

### ✅ Tests

- E2E tests for production vs development attribute handling ([3b23775](https://codeberg.org/tjdavid/coralite/commit/3b2377518ede5a57c45bc004ba2058da9cc30009))

### 🧹 Chores

- remove unused instanceId from component client hook ([393c05f](https://codeberg.org/tjdavid/coralite/commit/393c05ffc4add84f868a1991b29e526ccf78c83e))


## v0.43.0

> Comparing `coralite-v0.42.0` to `HEAD`

**Summary:** 8 commits

### ✨ Features

- Add observe pattern support to plugin testing (e2e) ([868e745](https://codeberg.org/tjdavid/coralite/commit/868e745de903ca5f092ebe6a0635c1ca96043c30))
- add test for observe pattern support via plugins ([4ad502e](https://codeberg.org/tjdavid/coralite/commit/4ad502ee84ebcc072a31fe1a9e523729bf90fd93))
- implement observe context method for explicit state side-effects ([affb182](https://codeberg.org/tjdavid/coralite/commit/affb1828056aebd4e8424aa33974e402fdcca391))
- new structure for `testing.mocks` in `coralite.config.js` ([d82819a](https://codeberg.org/tjdavid/coralite/commit/d82819a6ef3ae95d8a43bb817f590df70565852f))
- AST dependency scanner to track dynamic components (core) ([9c389df](https://codeberg.org/tjdavid/coralite/commit/9c389dfde3b0006bc9cfbb94e009df15336ea14f))

### ♻️ Code Refactoring

- improve error handling in utils/errors.js ([540107d](https://codeberg.org/tjdavid/coralite/commit/540107d7a48dc8566386dc396315b61d43e10bc6))

### ✅ Tests

- full coverage e2e tests for observe feature ([2876be7](https://codeberg.org/tjdavid/coralite/commit/2876be774168daeb5bb8f7af2c1573740f5fdc8b))

### 🔨 Other Changes

- ### Improvements Made ([bae7c9c](https://codeberg.org/tjdavid/coralite/commit/bae7c9c185b9851e45b1eba920c5f20c77eea554))


## v0.42.0

> Comparing `coralite-v0.41.0` to `HEAD`

**Summary:** 11 commits

### ✨ Features

- implement component build reporting in CLI ([2d792de](https://codeberg.org/tjdavid/coralite/commit/2d792de4c2f9f04d476c2ca2148b4b1991b146b2))
- expose build mode in server and client contexts ([19892ed](https://codeberg.org/tjdavid/coralite/commit/19892ed64e4e36f6cce4a87900fdb726997df1a5))
- implement mode-aware data-testid transformation and align E2E suites ([1dd6e85](https://codeberg.org/tjdavid/coralite/commit/1dd6e85cf1e248ff6621a9ab4b5ad588351f88d3))
- migrate E2E tests to use dedicated 'test' attribute ([391d79f](https://codeberg.org/tjdavid/coralite/commit/391d79f1e32c877a74e60b1dc6ca823b48fe5bd6))
- introduce declarative 'test' attribute (testing) ([7309b12](https://codeberg.org/tjdavid/coralite/commit/7309b127c0ea0f80672d96f06dc4dcf0069d93d0))
- expose environment mode to window.__coralite__.mode ([3c5a3d9](https://codeberg.org/tjdavid/coralite/commit/3c5a3d99fe0459eae2ae53efb2dfda8cec2da6b5))

### 🐛 Bug Fixes

- implement external component manifest to decouple HTML from component hashes ([bf72727](https://codeberg.org/tjdavid/coralite/commit/bf72727db95a822c88bd6b5a552d43b1b16293d8))
- stabilise tests by using class selectors instead of data-testid (e2e) ([2e0958b](https://codeberg.org/tjdavid/coralite/commit/2e0958b72f4b3ede1485f640cab8563bdfad2311))

### ♻️ Code Refactoring

- remove mode parameter from coralite context and logic (revert) ([5f22f3d](https://codeberg.org/tjdavid/coralite/commit/5f22f3decaf3659f9a9054ae2768a17afc692e37))
- Move llms configuration file to public assets ([447848e](https://codeberg.org/tjdavid/coralite/commit/447848e38ed13c271469890d0e9dfae1fb64b1f4))

### ✅ Tests

- client function receives correct context in CoraliteElement ([49de922](https://codeberg.org/tjdavid/coralite/commit/49de9222607a749072947f81ab6cc634aa490134))


## v0.41.0

> Comparing `coralite-v0.40.2` to `HEAD`

**Summary:** 13 commits

### ✨ Features

- E2E testing strategy ([9cbe4a6](https://codeberg.org/tjdavid/coralite/commit/9cbe4a606351bfe892a867c48ba16527567e4015))
- Add testing environment support for E2E tests (coralite) ([36a2998](https://codeberg.org/tjdavid/coralite/commit/36a2998c29ab8afa13c87611d15caade984b66fe))
- Improve data-testid generation logic in testing plugin (testing) ([eca4847](https://codeberg.org/tjdavid/coralite/commit/eca4847a83c44dc9005057e5dda5fcfb1127be90))
- Add script for building and testing Coralite application (coralite) ([821561e](https://codeberg.org/tjdavid/coralite/commit/821561e773369a7a68fa873fb6a9fcbd2e985dab))
- update testing mode configuration and features (coralite) ([94e908f](https://codeberg.org/tjdavid/coralite/commit/94e908f35077f56eb2ef9cfb480aa54bda3ae9fd))
- implement first-class testing mode ([e6a62ea](https://codeberg.org/tjdavid/coralite/commit/e6a62ea4e6716ee5bc707ac103467cdd49f9e2fb))

### 🐛 Bug Fixes

- allow shorthand attribute type definitions in CoraliteElement ([77dbacc](https://codeberg.org/tjdavid/coralite/commit/77dbaccc534f9ca9680184f2039f240f01b08a6e))

### 📚 Documentation

- document native HTML boolean attribute toggling logic ([57e8f43](https://codeberg.org/tjdavid/coralite/commit/57e8f43a06208f02b4c9f9cb5acf1e767839e28e))
- improve component attribute coercion (coralite) ([04d89c8](https://codeberg.org/tjdavid/coralite/commit/04d89c82932b49430fcf17fa500c24f0be3bd610))
- E2E testing documentation with detailed mode explanations ([52da43e](https://codeberg.org/tjdavid/coralite/commit/52da43eb7f0bab407a963e8047b593c41691367a))

### ♻️ Code Refactoring

- Optimize renderer by removing redundant ref processing ([0e30a99](https://codeberg.org/tjdavid/coralite/commit/0e30a99ac16ed162b88615bd33818b5896fa76a4))
- Update Playwright configuration for better test separation (coralite) ([2ccccd8](https://codeberg.org/tjdavid/coralite/commit/2ccccd8b93d39755ad71f9655b081e22bd9e596c))

### ✅ Tests

- verify native boolean attribute toggling behavior in CoraliteElement ([cf4ae7f](https://codeberg.org/tjdavid/coralite/commit/cf4ae7f80badef2fbf1ccded6066698c3327535a))


## v0.40.2

> Comparing `coralite-v0.40.1` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- address TypeError in onPageDelete handler and update obsolete unit tests ([4eec7d4](https://codeberg.org/tjdavid/coralite/commit/4eec7d4481d15896b1eff5ba46311ec6382d20b0))
- implement recursive dependency tracking for incremental builds ([bea4e6c](https://codeberg.org/tjdavid/coralite/commit/bea4e6c9132654e6beadd335aed7044151d9fd46))

### ♻️ Code Refactoring

- Remove unnecessary post-definition element upgrade logic (coralite) ([f19b208](https://codeberg.org/tjdavid/coralite/commit/f19b20828ad44d36dd2a7c330a859f56658fc16b))


## v0.40.1

> Comparing `coralite-v0.40.0` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- implement robust asset tracking and improved build cleanup ([254a1f2](https://codeberg.org/tjdavid/coralite/commit/254a1f2a11b4e4b3e61b92f6945511b71d6d7ed4))

### ✅ Tests

- update invalid custom element name in warning tests ([32fd5b2](https://codeberg.org/tjdavid/coralite/commit/32fd5b2b49294499f29ca5e9e18d0e87a0a3fa37))
- add asset tracking functionality to Coralite tests (coralite) ([8251e8e](https://codeberg.org/tjdavid/coralite/commit/8251e8e43a7dc71a465b3a259b2fc88f33a232d3))


## v0.40.0

> Comparing `coralite-v0.39.0` to `HEAD`

**Summary:** 8 commits

### ✨ Features

- upgrade window.__coralite_ready__ to Granular Lifecycle Manager ([ff179f3](https://codeberg.org/tjdavid/coralite/commit/ff179f3f1ab06b34d377b70c8e176a2fa947ee15))
- support development and production test builds (e2e) ([08a0b00](https://codeberg.org/tjdavid/coralite/commit/08a0b00e036a14bf056b2817cca85c842f7e5560))
- enhance assets support and add integration tests (scripts) ([cc814c3](https://codeberg.org/tjdavid/coralite/commit/cc814c3ec89f04f3b410994e08a356ed2b0a3c42))

### 🐛 Bug Fixes

- fix imperative component caching in development (coralite) ([a9a4a49](https://codeberg.org/tjdavid/coralite/commit/a9a4a49a2356f95377bc46c571d08acfa46310e1))

### ♻️ Code Refactoring

- global lifecycle tracker to window.__coralite__.lifecycle (coralite) ([973c326](https://codeberg.org/tjdavid/coralite/commit/973c3262cdc324faa037d929bdb435950eb1f10b))
- change dash separator to colon in package.json scripts ([7dff314](https://codeberg.org/tjdavid/coralite/commit/7dff314ff036bc3cf590b4d2d8442c332b3a9f8f))

### ✅ Tests

- add robust coverage for imperative component caching (coralite) ([4207caa](https://codeberg.org/tjdavid/coralite/commit/4207caa3f3b9119ea76bd50847249ba72493c0bd))

### 🧹 Chores

- update build:html script path (coralite) ([a35df6d](https://codeberg.org/tjdavid/coralite/commit/a35df6d291436e58e44de3d93c25c320c30866ff))


## v0.39.0

> Comparing `coralite-v0.38.6` to `HEAD`

**Summary:** 5 commits

### ✨ Features

- implement incremental production builds and update ISR tests (coralite) ([03fd5e7](https://codeberg.org/tjdavid/coralite/commit/03fd5e717f4eef8fa49b115f4e144c5c06b20eb1))
- implement incremental builds in coralite-scripts ([addedab](https://codeberg.org/tjdavid/coralite/commit/addedabf86262905ee6534ed101c5d3a6f4e69c1))
- use serialize-javascript for per-page hydration data ([2a04799](https://codeberg.org/tjdavid/coralite/commit/2a04799a23447dea02331e854ae633f7eca8827b))
- use serialize-javascript for plugin config and add E2E tests ([742e602](https://codeberg.org/tjdavid/coralite/commit/742e602ab550608a2a692e3a23c2327968ce0c4a))
- use serialize function for plugin configurations (coralite) ([a6254c2](https://codeberg.org/tjdavid/coralite/commit/a6254c2943b6c7241d5d7b5fab63959a923567e2))


## v0.38.6

> Comparing `coralite-v0.38.5` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- ensure imperative getters work as template tokens ([80fa114](https://codeberg.org/tjdavid/coralite/commit/80fa114ef409fe7b6bbfc91c258ee8c3902e3d8b))


## v0.38.5

> Comparing `coralite-v0.38.4` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- apply display: contents to imperative components ([f749dcd](https://codeberg.org/tjdavid/coralite/commit/f749dcde0696b5e2246272b1df6c8201210f612e))

### 🧹 Chores

- update dependencies across workspace packages ([dc88087](https://codeberg.org/tjdavid/coralite/commit/dc880879d697b09e5d0f60ab704da09873adda09))
- update Playwright to version 1.61.0 ([1bd2a6e](https://codeberg.org/tjdavid/coralite/commit/1bd2a6eb60175257f3282639a8a14aae76ebda35))


## v0.38.4

> Comparing `coralite-v0.38.3` to `HEAD`

**Summary:** 4 commits

### ✨ Features

- extract components and add client-side hooks support (plugins) ([d970167](https://codeberg.org/tjdavid/coralite/commit/d9701678c538fc35b770274df2974bfae2c88d6a))
- transition to external CSS and fix imperative component styles ([8120c37](https://codeberg.org/tjdavid/coralite/commit/8120c377d7ca7184335a789a2d52d2190ab769b0))

### 🐛 Bug Fixes

- relocate onBeforeComponentRender hook execution ([327a416](https://codeberg.org/tjdavid/coralite/commit/327a4160f180051944d29990f3d354fb42e68d70))
- production CSS minification and robust component registration ([29b7d31](https://codeberg.org/tjdavid/coralite/commit/29b7d31ae609839f4c9e81771a040149210227f9))


## v0.38.3

> Comparing `coralite-v0.38.2` to `HEAD`

**Summary:** 7 commits

### ✨ Features

- process HTML and reorder lifecycle hooks (coralite) ([90f8dbc](https://codeberg.org/tjdavid/coralite/commit/90f8dbcee9accb3d9ddfdbbd0120f12349960fed))

### 🐛 Bug Fixes

- ensure sitemap includes all pages during incremental builds (website) ([9504e0e](https://codeberg.org/tjdavid/coralite/commit/9504e0ed80a2b88b66de47177bb83f58da71cf8e))

### 📚 Documentation

- emphasize page-component boundary and discourage page-level scripts ([00bf65d](https://codeberg.org/tjdavid/coralite/commit/00bf65d4a35dfc7bd2f2e85776ac03e44f642573))

### 🎨 Styles

- format test fixtures for consistency ([99d0f16](https://codeberg.org/tjdavid/coralite/commit/99d0f161c35ce8e4a58067fd23c5be95919af1fe))

### ♻️ Code Refactoring

- e2e test audit and fixture restructuring ([57961e3](https://codeberg.org/tjdavid/coralite/commit/57961e32dc65d2d56014bd4b6e1f12d1cc5d3b98))
- align E2E tests and fixtures with 'pages are consumers' architecture ([3ff589e](https://codeberg.org/tjdavid/coralite/commit/3ff589e516725dbffee3231706d089062efa51d8))

### 🧹 Chores

- remove unused tests ([947db01](https://codeberg.org/tjdavid/coralite/commit/947db016e8690e4e392840129a5d567f3bdd6201))


## v0.38.2

> Comparing `coralite-v0.38.1` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- ensure server() results propagate to client state and getters ([bca02d2](https://codeberg.org/tjdavid/coralite/commit/bca02d2b9f8605a00ef828e04f54b50dbd803bab))


## v0.38.1

> Comparing `coralite-v0.38.0` to `HEAD`

**Summary:** 3 commits

### ✨ Features

- handle dynamically loading components via innerHTML ([ba6c3a1](https://codeberg.org/tjdavid/coralite/commit/ba6c3a1de92640b1d4678065280a073777812d13))

### 🐛 Bug Fixes

- provide client-side plugins with config and remove values (coralite) ([67c8246](https://codeberg.org/tjdavid/coralite/commit/67c8246ac26c434979b9fc1eee7abaa0cc555d67))
- correctly type instanceContext in plugin context functions ([c3cdfaf](https://codeberg.org/tjdavid/coralite/commit/c3cdfafe3a148e72ee533e468b86f704efb502ec))


## v0.38.0

> Comparing `coralite-v0.37.2` to `HEAD`

**Summary:** 20 commits

### ✨ Features

- implement namespaced plugin access with lazy resolution and caching ([374735e](https://codeberg.org/tjdavid/coralite/commit/374735e31bfdc57fbfaec2318be0b8b2e3e103d0))
- enforce two-phase plugin pattern and fix base evaluation path population ([55be180](https://codeberg.org/tjdavid/coralite/commit/55be18019f623ab9fa559ea973c8f0cbed198bac))
- improve createTestProject and refactor unit tests ([fddf2ab](https://codeberg.org/tjdavid/coralite/commit/fddf2ab4ef7c4c2373136ab4a1b5e9b05283094d))
- implement on-demand script loading for imperative components (core) ([fc6803e](https://codeberg.org/tjdavid/coralite/commit/fc6803e7333a301cdfe72f931239aaa57139ca1f))
- site-wide bundling for development with incremental updates ([1cfa40c](https://codeberg.org/tjdavid/coralite/commit/1cfa40c881c5a334671c8d5a051de8c1defedeec))
- site-wide stable chunk hashes and browser caching. ([c419e5d](https://codeberg.org/tjdavid/coralite/commit/c419e5d74f1fcbdcc2f526d203ecb7b095f9f098))
- remove server.exports virtual modules in favor of server.context injection (plugins) ([2e23859](https://codeberg.org/tjdavid/coralite/commit/2e238592f0dd08e35d2a242d3bd0672a6643bd3f))
- implement isomorphic contextual resolution for plugins (core) ([59c6fd1](https://codeberg.org/tjdavid/coralite/commit/59c6fd1b919e2e61f4009febe1fb18681b7dc45f))

### 🐛 Bug Fixes

- correct CLI import path and sync version (coralite) ([3674fec](https://codeberg.org/tjdavid/coralite/commit/3674fecb17d4ab24ff2fae9b1f36b20817d4dd65))
- ensure metadata is correctly extracted from components in head (plugins) ([4c7fe7d](https://codeberg.org/tjdavid/coralite/commit/4c7fe7db47e90b76efa0742b2765739ccb53ae93))
- use async locators to resolve race conditions in tests (e2e) ([cf7a1bf](https://codeberg.org/tjdavid/coralite/commit/cf7a1bf5bf5f9b820cf0fc90e2d5ab26c78f2dd0))
- prevent overwriting existing data-testid attributes (testing) ([84b2176](https://codeberg.org/tjdavid/coralite/commit/84b21762c93453f2d5bdaabf5c95edc47a48054d))

### ⚡ Performance Improvements

- replace forEach loops with traditional for loops in renderer.js ([e1bc823](https://codeberg.org/tjdavid/coralite/commit/e1bc823663aae558f31e28fe17253f8663e0811f))

### 📚 Documentation

- clarify Two-Phase Resolver pattern in server context ([1cb03f7](https://codeberg.org/tjdavid/coralite/commit/1cb03f7d7e2c6a0e76cfa0b98708be5174763a69))
- update defineComponent guide and error message ([7f5389c](https://codeberg.org/tjdavid/coralite/commit/7f5389c73e3664fadeef55f75ce2bf7d90104538))

### ♻️ Code Refactoring

- simplify complex conditional in script-manager.js ([fb24917](https://codeberg.org/tjdavid/coralite/commit/fb2491787d36e90439d402f81e0e8005b8ece1dd))
- use options objects for internal renderer functions (coralite) ([df2b5c9](https://codeberg.org/tjdavid/coralite/commit/df2b5c924d9a4fad4e5ba724ee8c63dc11005b27))
- remove plugin setup phase in favor of context phase 1 ([7287e73](https://codeberg.org/tjdavid/coralite/commit/7287e73c3e120bf88805b25d7d728efb4cfc480a))

### ✅ Tests

- add global context mutation and inter-plugin interop tests (server & client) ([4536814](https://codeberg.org/tjdavid/coralite/commit/4536814eabf795e2b8364d67f72a0d6ed5462b5d))
- add build-utils unit tests and fix test paths (coralite-scripts) ([71e015b](https://codeberg.org/tjdavid/coralite/commit/71e015b79153809f8cbaefebf305da6c00286fe0))


## v0.37.2

> Comparing `coralite-v0.37.1` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- bundle missing plugin and utility files for browser runtime (build) ([8bbcf1f](https://codeberg.org/tjdavid/coralite/commit/8bbcf1f50fa3a53f4338e51084cbba9448974c04))


## v0.37.1

> Comparing `coralite-v0.37.0` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- clear script cache on component changes in dev server ([2e90be0](https://codeberg.org/tjdavid/coralite/commit/2e90be03f20776d2219af8650945e3589c1abb32))
- robust filesystem operations in staticAssetPlugin (plugins) ([b6aa2c3](https://codeberg.org/tjdavid/coralite/commit/b6aa2c3f5955d608d5a34000dbcd89223dbf3c56))


## v0.37.0

> Comparing `coralite-v0.36.3` to `HEAD`

**Summary:** 59 commits

### ✨ Features

- replace md5 with xxHash64 for manifest hashing ([b89a71d](https://codeberg.org/tjdavid/coralite/commit/b89a71dd6cafedf3d90bb27d619d78e957e3acb1))
- reintegrate CoraliteError across the engine ([805a475](https://codeberg.org/tjdavid/coralite/commit/805a475af72347bf10a0158d61f72834e2ac7458))
- force rebuild in development mode for renderer (coralite) ([e44c954](https://codeberg.org/tjdavid/coralite/commit/e44c9545bf50839e606ce21d8f1acdbd45bc185d))
- integrate refs plugin into core ([43e81bd](https://codeberg.org/tjdavid/coralite/commit/43e81bd167b30c40c765d27d8f460bf04c218c2c))
- Inject plugin name into client context ([9c9aeb2](https://codeberg.org/tjdavid/coralite/commit/9c9aeb251d45c3da3355ebb4f263d60e933a92d5))
- advanced visual error reporting with source snippets and robust VM location recovery ([04982d9](https://codeberg.org/tjdavid/coralite/commit/04982d95bb510b3860f5f85e99b755427a381207))
- visual error reporting with code snippets and source pointers ([9c3faf8](https://codeberg.org/tjdavid/coralite/commit/9c3faf88cda8c4066b17182aa52d4eede799579b))
- replace coralite-plugin-aggregation with local implementation ([dd9522a](https://codeberg.org/tjdavid/coralite/commit/dd9522a81b8c0e724a54cabc0c53da8aa8dfb578))
- add isomorphic e2e registry test and update plugin typedefs ([64cb3e0](https://codeberg.org/tjdavid/coralite/commit/64cb3e068829eb55f5651727f850bcba74d488e1))
- implement Plugin Service Registry and parallel initialization ([dd3d39c](https://codeberg.org/tjdavid/coralite/commit/dd3d39ca29303e384f8ce0a87e80caf96f5e3f98))
- Enhance documentation with asset management and plugin details ([ba50d9b](https://codeberg.org/tjdavid/coralite/commit/ba50d9b860488e4acd2145cf92275216030575b2))

### 🐛 Bug Fixes

- harden regular expressions against ReDoS in error handling ([508b67e](https://codeberg.org/tjdavid/coralite/commit/508b67e5c543fa8387e1bb26e545f2575d368fd0))
- move build queue resolution after onBeforeBuild hooks ([885bad3](https://codeberg.org/tjdavid/coralite/commit/885bad35b867039c3a007b7b295f25ccb0b3152b))
- move defaultValues out of compiled js and refactor base registration ([7fcce0f](https://codeberg.org/tjdavid/coralite/commit/7fcce0fa110578745bef8dc1911446a238a4b781))
- implement robust importModuleDynamically for VM modules ([593bc82](https://codeberg.org/tjdavid/coralite/commit/593bc823a830d0c6c073923308ec72d689b28d67))
- prevent server-side utility leakage into client bundle ([5797410](https://codeberg.org/tjdavid/coralite/commit/5797410b2057bec0029842185a91487d8602cf20))
- prevent server.exports leaking into component data state ([c80400c](https://codeberg.org/tjdavid/coralite/commit/c80400c1b606f96570fc2560de9b7b10a056dced))
- prevent plugin exports from leaking into component state (with physical fixtures) ([e2349ae](https://codeberg.org/tjdavid/coralite/commit/e2349aecbfa8b86922e021053e69bea6f7bc3f24))
- resolve plugin name conflict and clean up dead code ([79f2e79](https://codeberg.org/tjdavid/coralite/commit/79f2e79d987d04e208ebac316473ff26df7c79e8))
- prevent plugin name conflict from externalizing imports ([9512db1](https://codeberg.org/tjdavid/coralite/commit/9512db101d5332f421d1c548d2d940db301138ae))
- resolve all tsc errors and export types from coralite ([75f5466](https://codeberg.org/tjdavid/coralite/commit/75f5466019807e0b565eb31a557133e82be42998))
- resolve all pnpm run lint errors\n\nSystematically addressed all lint errors across the repository by:\n\n- Removing unused variables, arguments, and imports.\n- Refactoring `catch (e)` to `catch` where the error object was unused.\n- Adding missing JSDoc descriptions in `eslint.config.js`.\n- Fixing indentation issues in documentation files.\n- Ensuring all unit tests pass after changes. ([632fa7d](https://codeberg.org/tjdavid/coralite/commit/632fa7dd67c4de87e936539f57dac84a5e2633ce))
- namespaced plugin context and cleanup phase 2 pollution ([292c95a](https://codeberg.org/tjdavid/coralite/commit/292c95ad84817c9abe05e467d11bc1a44d9a1355))
- improve plugin export function types ([a4d3536](https://codeberg.org/tjdavid/coralite/commit/a4d353696971de5e778f3fee463eb0fba3192cd5))
- handle page object correctly in head components ([cc2002d](https://codeberg.org/tjdavid/coralite/commit/cc2002d4f1e1b7edf44f345a4950721aa379ad50))
- improve component debugging and sourcemap accuracy (core) ([799162a](https://codeberg.org/tjdavid/coralite/commit/799162ac96ca1bfd4cdb774e348f473c4b64d89d))
- isolate server-side dependencies from client runtime ([cdd57ed](https://codeberg.org/tjdavid/coralite/commit/cdd57ed304203c4d1019a62de0ff2c75681dad9a))
- implement "Void = Bypass" paradigm for slots (core) ([251d41c](https://codeberg.org/tjdavid/coralite/commit/251d41cf74e5634839bf1d8c8e3dd32a49bce957))
- Correct indentation in registry test fixture HTML (coralite) ([15fdda2](https://codeberg.org/tjdavid/coralite/commit/15fdda28d5e3fecda10cc4baa8cdd162e8c5fa57))

### ⚡ Performance Improvements

- optimize dev-mode rendering performance ([b56b3e4](https://codeberg.org/tjdavid/coralite/commit/b56b3e44a71c00a342ab815fdd9d5ba879f5d816))
- optimize AST node creation and cloning ([7650ca3](https://codeberg.org/tjdavid/coralite/commit/7650ca3cd1262f9f44a86f0a1b25d9e2fe4e1b18))

### 📚 Documentation

- update plugin context documentation and API schema (api) ([0c3968b](https://codeberg.org/tjdavid/coralite/commit/0c3968bdbe119fe106fdf0dd553d838ccb1a3bc1))
- add missing JSDoc descriptions to @params and @propertys ([d48c4a8](https://codeberg.org/tjdavid/coralite/commit/d48c4a8c9b983304ab9e41058a9dd95735387f77))
- update architecture documentation ([1e36a80](https://codeberg.org/tjdavid/coralite/commit/1e36a8019bc513b5b4f5fe15f3ca97aae9ae4073))
- "Void = Bypass" for slots (core) ([b55cf10](https://codeberg.org/tjdavid/coralite/commit/b55cf1045090df324b329cce4a23ecc696476193))
- refine plugin documentation and implementation for global context and config ([d0a8d86](https://codeberg.org/tjdavid/coralite/commit/d0a8d861cd5e3ac1331598f03bd4ee58b0ae80eb))

### ♻️ Code Refactoring

- Update type definition for XXHash64Raw in manifest (coralite) ([bdc7013](https://codeberg.org/tjdavid/coralite/commit/bdc7013af9d86d689bf4928a24302cdca6076006))
- Update imports to use core and server utilities (benchmarks) ([f906471](https://codeberg.org/tjdavid/coralite/commit/f906471745a128a417993caa0e88c1d83df55225))
- reoganise utilities (coralite) ([5b3e385](https://codeberg.org/tjdavid/coralite/commit/5b3e38597ee43c0aa818fcca1b84248e98bfad4c))
- Ensure slots property is an array before processing ([601ca8e](https://codeberg.org/tjdavid/coralite/commit/601ca8e947c962bafbf207c8d2274ea03b96a8db))
- simplify JSDoc type organization and exports ([34354c9](https://codeberg.org/tjdavid/coralite/commit/34354c9efba398c1ece54dc9ee513b0a45bccdb9))
- Update plugin callback signatures for better type safety ([d281db0](https://codeberg.org/tjdavid/coralite/commit/d281db053a7ef30168ffaec1cc959889b806e293))
- update plugin Phase 1 signature to single argument ([6704122](https://codeberg.org/tjdavid/coralite/commit/6704122ffa0fda48daabd555b7eac04304d3383a))
- rename HTMLData physical property to virtual ([0cd533d](https://codeberg.org/tjdavid/coralite/commit/0cd533d2adad84003ca29c0fdb95a3803aec7b5c))
- enhance server-side DOM API and ensure AST integrity ([df003b6](https://codeberg.org/tjdavid/coralite/commit/df003b6e90267804bba49529a2cb4b8f69823959))
- removes numbered comments across various files ([861eeda](https://codeberg.org/tjdavid/coralite/commit/861eeda65924a6a2e25ef9881c97e3e1fcd0b412))
- resolve JSDoc and type check nitpicks ([1e96f31](https://codeberg.org/tjdavid/coralite/commit/1e96f3175b6fce5d7247b6e600ac537019577b4f))
- convert Coralite class to async factory function ([0827da6](https://codeberg.org/tjdavid/coralite/commit/0827da6d04dadd5df2bf3a87dc8041128ca5c367))
- Include registry in library build process (coralite) ([ce4ae83](https://codeberg.org/tjdavid/coralite/commit/ce4ae834b49382137c8a5938c63dfb2455673998))
- Update TypeScript target to ES2024 (coralite) ([824a700](https://codeberg.org/tjdavid/coralite/commit/824a700b5536f1f38a4a0197fb46e8cfd70dc6d3))
- Disable strict mode in tsconfig.json (coralite) ([cb20ce6](https://codeberg.org/tjdavid/coralite/commit/cb20ce6fec09b66d7caf1c4c12e67bb34eeec215))

### 🧹 Chores

- Update coralite executable permissions (build) ([33abe6b](https://codeberg.org/tjdavid/coralite/commit/33abe6bcb4de1a5567914ebe465419d08251f0d2))
- replace jsconfig.json with tsconfig.json and fix type errors ([49dfd0d](https://codeberg.org/tjdavid/coralite/commit/49dfd0db7c8181c1bf03845497d3890c880107e1))
- Add @types/serialize-javascript dependency to coralite package ([339d8b5](https://codeberg.org/tjdavid/coralite/commit/339d8b588a781f63c6cee8df34fcb2b5505050e3))

### 🔨 Other Changes

- Implement ISR and Three-Phase Sealed Queue Architecture ([31df5e6](https://codeberg.org/tjdavid/coralite/commit/31df5e67371263bf038e83b1762abae496354182))
- Refactor JSDoc types and improve public API definition ([2ceefa6](https://codeberg.org/tjdavid/coralite/commit/2ceefa61aae06aea9fc0410ab437dade3e505e05))
- Refactor: Modularize Coralite engine into specialized factories ([a64ca3e](https://codeberg.org/tjdavid/coralite/commit/a64ca3eb6897b8fd007493e66459989a218c8b2d))
- styles: add spacing ([4097b61](https://codeberg.org/tjdavid/coralite/commit/4097b61909a23ae27c4cc7269d541dbe13c5cc15))
- Refactor plugin system to use sequential global context mutation ([31e9ea8](https://codeberg.org/tjdavid/coralite/commit/31e9ea8c82b7ebb9d8ad6e232abf5cb100036e93))


## v0.36.3

> Comparing `coralite-v0.36.2` to `HEAD`

**Summary:** 3 commits

### 📚 Documentation

- Update README for coralite manual installation instructions ([63c992d](https://codeberg.org/tjdavid/coralite/commit/63c992d7e17ea193d28145139b6856e553bfd2a1))
- standardize plugin hooks with explicit context objects and improved JSDocs ([91cd45e](https://codeberg.org/tjdavid/coralite/commit/91cd45ebe781b0688db52d725b0bda223daf1173))
- refine plugin hook JSDocs with flat context intersections ([03aeb33](https://codeberg.org/tjdavid/coralite/commit/03aeb33cf6ffdcff01c5275454f9cfe91e3e6e82))


## v0.36.2

> Comparing `coralite-v0.36.1` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- build optimization and resolution fix ([5926f5b](https://codeberg.org/tjdavid/coralite/commit/5926f5b85d4cfea4ed144520b57951e0c67cef39))

### ♻️ Code Refactoring

- adjust plugin imports in build script (tests) ([0938669](https://codeberg.org/tjdavid/coralite/commit/09386698a06d7b675d057fad0f77ae8f366914c9))


## v0.36.1

> Comparing `coralite-v0.36.0` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- ensure HTML hydration respects binding type and preserves attributes ([63af2d9](https://codeberg.org/tjdavid/coralite/commit/63af2d9c5df4acb284ac21dcbbc71b3b70c2aeea))


## v0.36.0

> Comparing `coralite-v0.35.0` to `HEAD`

**Summary:** 38 commits

### ✨ Features

- implement modular styles configuration and generic build pipeline ([46f42a4](https://codeberg.org/tjdavid/coralite/commit/46f42a4b1b32e925c18c9061104f7ebf7c8b00cd))
- implement no-hydration attribute for host-tag and c-token stripping ([132d1e7](https://codeberg.org/tjdavid/coralite/commit/132d1e790a9eb3c28375931e10e787ed68f85853))
- implement onDisconnected plugin hook (coralite) ([ce18093](https://codeberg.org/tjdavid/coralite/commit/ce18093f1ab23233d67f314c4746a65c02001ac3))
- implement client-side hooks for onBeforeComponentRender and onAfterComponentRender ([553f2d9](https://codeberg.org/tjdavid/coralite/commit/553f2d958c8a6254db68d0b30c6303e4b3443e91))
- refactor Coralite to native Web Component hydration ([a8b2391](https://codeberg.org/tjdavid/coralite/commit/a8b2391aa97892e27a1d866140be90349cd59523))
- implement whitelist-based boolean attribute interception ([22c963f](https://codeberg.org/tjdavid/coralite/commit/22c963fcdb1da9ed67505947de9d3c350d37e9ea))

### 🐛 Bug Fixes

- align types for component options and refs in client runtime (coralite) ([c7f58f0](https://codeberg.org/tjdavid/coralite/commit/c7f58f002105e93a4796fc24a4792be4da6dbb96))
- prevent ReferenceError: HTMLElement is not defined in Node.js ([3da3ee0](https://codeberg.org/tjdavid/coralite/commit/3da3ee00b2f2795dfbfcd48d86b5676c9e284404))
- resolve TypeScript errors in coralite-element and refs plugin ([0376524](https://codeberg.org/tjdavid/coralite/commit/037652447a8fa3d1ab9cbd688a0a7e1564476c89))
- fix hydration map root path boundary (coralite) ([1b3166d](https://codeberg.org/tjdavid/coralite/commit/1b3166dd606836f275da70c28d83a8e70495ab0d))
- include component render hooks and preserve hydration state ([0424af7](https://codeberg.org/tjdavid/coralite/commit/0424af7e769156bcb7c3b1f3ff06598be2f761ac))
- resolve website build failure by unbundling coralite lib and improving asset writing ([c247c12](https://codeberg.org/tjdavid/coralite/commit/c247c12d684ed74ee830fa8d9d6e3515c6dc420d))
- component state isolation & SSR lifecycle hooks ([5ce0d92](https://codeberg.org/tjdavid/coralite/commit/5ce0d92b74b6eb0911fb173abf5f712e697c1a00))
- implement whitelist-based boolean attribute interception ([e324431](https://codeberg.org/tjdavid/coralite/commit/e324431d17213f4d65d220d6b84b3604f49874fb))

### 📚 Documentation

- update READMEs and website for 1.0.0 release ([c056c60](https://codeberg.org/tjdavid/coralite/commit/c056c60076e9caeb07d1d273835ef6c31bc7db0c))
- add CoraliteSession typedef and update JSDocs across codebase ([72f0dbf](https://codeberg.org/tjdavid/coralite/commit/72f0dbfd9bfd91ba2ffab1aecd572a917e05ce06))
- add comprehensive JSDoc to CoraliteElement ([1277f7e](https://codeberg.org/tjdavid/coralite/commit/1277f7ea2c9eae6fb19b5fad361ecf6752723292))
- update llms directives for ast splicing ([fd8e41a](https://codeberg.org/tjdavid/coralite/commit/fd8e41ae49f362303531262293c231988c70de46))
- update llms documentation with css scoping details ([bce0deb](https://codeberg.org/tjdavid/coralite/commit/bce0deb72b9d69b4132ef5872bccb5488d054221))

### ♻️ Code Refactoring

- update root element type in signature (coralite) ([892bef2](https://codeberg.org/tjdavid/coralite/commit/892bef299ec48801ff3f7d3b07cd4bad2e4d1ab0))
- replace render context with session object (coralite) ([48d15a5](https://codeberg.org/tjdavid/coralite/commit/48d15a56d7c65b236af50134f14f6883ec1459c2))
- introduce render versioning for race condition safety (coralite) ([a0dee82](https://codeberg.org/tjdavid/coralite/commit/a0dee82bac6e546f84d00cc82043e111d7455f6c))
- remove initial ref hydration in CoraliteElement ([4e98591](https://codeberg.org/tjdavid/coralite/commit/4e98591ede470c957277e15813807954e8be6d09))
- update context handling to use renderContext (runtime) ([7571207](https://codeberg.org/tjdavid/coralite/commit/7571207703153f1f9f61f6d00cb02c871d8d625e))
- rename renderContext to session and update hook payloads ([f56536f](https://codeberg.org/tjdavid/coralite/commit/f56536fa900bc704545beacf78846f0c602f626d))
- implement deterministic component IDs (core) ([834a8c8](https://codeberg.org/tjdavid/coralite/commit/834a8c83d6ad5b662736593e4dce2acd8f94a534))
- improve slot handling and runtime generation (coralite) ([755ecca](https://codeberg.org/tjdavid/coralite/commit/755ecca7ccb8624a9da12db8ffdbe4c13bd4d021))
- implement isomorphic plugin API with server/client separation ([cafd013](https://codeberg.org/tjdavid/coralite/commit/cafd013c8439803d374ff6b75c3eb39e76f418b4))
- adjust hydration map generation logic (coralite) ([43508f4](https://codeberg.org/tjdavid/coralite/commit/43508f4fdace7368adb78768c78e6e2484c35901))

### ✅ Tests

- migrate unit tests to happy-dom ([27447ce](https://codeberg.org/tjdavid/coralite/commit/27447ce51f0c03ebb2cc8c45db61f7f1c587848e))
- update test fixture selectors to use refs (fixtures) ([d9dcc73](https://codeberg.org/tjdavid/coralite/commit/d9dcc73fd71e116963b8328b4f78a1e1dfb85c0c))
- update e2e tests to use refs and testingPlugin pattern ([0eb0d5c](https://codeberg.org/tjdavid/coralite/commit/0eb0d5c2261b98fbd25ba543f4052ed2d4201efe))
- add e2e tests for boolean attributes ([773960e](https://codeberg.org/tjdavid/coralite/commit/773960e5ebb290e06c3fb923c108339942b1e993))

### 🧹 Chores

- update post-css ([2891819](https://codeberg.org/tjdavid/coralite/commit/28918194a34f9038a4b350d3f93d270373d8d961))
- Updates Playwright test dependency to version 1.60.0. ([fb869d8](https://codeberg.org/tjdavid/coralite/commit/fb869d82a016beb5bc99a85f74a18ae2a8410ede))

### 🔨 Other Changes

- Merge branch 'web-components' ([305aef8](https://codeberg.org/tjdavid/coralite/commit/305aef866363e088241253bdbb901b13296c8c64))
- Fix component scope leakage and implement isomorphic lifecycle hooks ([64e72d4](https://codeberg.org/tjdavid/coralite/commit/64e72d485daf1ef1266dfc3faccad3acd8fd6e6e))
- Refactor: Final clean removal of root from all script and plugin contexts ([5567c93](https://codeberg.org/tjdavid/coralite/commit/5567c9357ad0bab5cafe0cfdd8271d0734c41e25))


## v0.35.0

> Comparing `coralite-v0.34.0` to `HEAD`

**Summary:** 18 commits

### ✨ Features

- rename method API to exports and improve context injection (plugin) ([fe165f7](https://codeberg.org/tjdavid/coralite/commit/fe165f7959fa5892e482086c3dca14465890ef5c))

### 🐛 Bug Fixes

- update e2e tests for new plugin exports API ([230dcd2](https://codeberg.org/tjdavid/coralite/commit/230dcd2d8c133f3a84bdf22403c9956807e24e7c))
- protect internal properties and prototype methods with Object.defineProperties (coralite) ([6fc5e6c](https://codeberg.org/tjdavid/coralite/commit/6fc5e6ccdcffc6bd99936f1f2a800f2fc602b740))

### ⚡ Performance Improvements

- overhaul production memory management for 1M+ page scalability ([8223203](https://codeberg.org/tjdavid/coralite/commit/8223203aca181dee7c8a00fc1571c94ce9c8c7f7))
- optimize memory footprint by implementing on-demand parsing for pages ([94f90c6](https://codeberg.org/tjdavid/coralite/commit/94f90c67315e577d93d347161c0974d66edd8489))

### 📚 Documentation

- clarified `llms.txt` regarding the plugin exports system and virtual module imports. ([91a895b](https://codeberg.org/tjdavid/coralite/commit/91a895bb826e589ead4e080df2eed532f007cac7))
- remove deprecated definePlugin method from state plugin ([7b7ef69](https://codeberg.org/tjdavid/coralite/commit/7b7ef697f152cf2391027ab3e0ad1bc393635511))
- update plugin export documentation for server-side context ([60cadf6](https://codeberg.org/tjdavid/coralite/commit/60cadf6203b710c98ed93d3f53fe801b20cc9844))
- Revise exports to use two-phase currying and virtual modules. (plugins) ([d796257](https://codeberg.org/tjdavid/coralite/commit/d796257d86c688690fed78c64084b96a2446696a))
- document plugin exports context binding (website) ([e725a88](https://codeberg.org/tjdavid/coralite/commit/e725a88bc17c7d07076271293f6420d243c261b1))

### ♻️ Code Refactoring

- eliminate code smells and update typings (plugins) ([a2e7ec0](https://codeberg.org/tjdavid/coralite/commit/a2e7ec0a884e6a9b0b30eb8ac4641be5bcd8e9ea))
- clean up unused plugin typedefs (types) ([188123e](https://codeberg.org/tjdavid/coralite/commit/188123eb5984c376a8f68d903dfe782bdab67532))
- bind plugin context via 'this' instead of trailing argument ([881c288](https://codeberg.org/tjdavid/coralite/commit/881c288c824c5e7b66421f246fab1e9244423d42))
- resolve code smells in core engine (coralite) ([f97ccf6](https://codeberg.org/tjdavid/coralite/commit/f97ccf64ef3a01d4e5fcf91624fc9ae1ed6f7bb9))
- Update LLM directives for Coralite component development ([9080175](https://codeberg.org/tjdavid/coralite/commit/90801756e95581df871681fc98b0c9d2ebba71f6))

### ✅ Tests

- add CLI selection to benchmark script (coralite) ([e3dd4f3](https://codeberg.org/tjdavid/coralite/commit/e3dd4f3f4f0570560d075e3bc94764b3767e9cfc))

### 🧹 Chores

- remove unused file ([725b55c](https://codeberg.org/tjdavid/coralite/commit/725b55c03db6ba17bedf7cd4d7063829931ca420))

### 💥 Breaking Changes

- coralite plugin exports to two-phase currying ([157060c](https://codeberg.org/tjdavid/coralite/commit/157060ca62cba365ca2a337722a4fe567a78cd21))


## v0.34.0

> Comparing `coralite-v0.33.1` to `HEAD`

**Summary:** 11 commits

### ✨ Features

- improve error reporting with CoraliteError ([3705145](https://codeberg.org/tjdavid/coralite/commit/3705145138a1c395a4f54dbe6acb7045cc929caf))

### 📚 Documentation

- update user card component example (coralite) ([5f814d4](https://codeberg.org/tjdavid/coralite/commit/5f814d4f5b7ffd7f6c503690f121233b55506a23))
- update documentation across core concepts ([0c4fc91](https://codeberg.org/tjdavid/coralite/commit/0c4fc91e2bb89a327ab1ac8f83d6b9ad99259c9f))
- update script context arguments documentation ([6abfc7b](https://codeberg.org/tjdavid/coralite/commit/6abfc7b23a5ed2af606451be4db166a8fa1751d3))
- update llms directives for coralite ([2fa8ea0](https://codeberg.org/tjdavid/coralite/commit/2fa8ea08f180372ce1c11f1c4deab6c4c9f601ce))
- update component and plugin APIs (coralite) ([6b01545](https://codeberg.org/tjdavid/coralite/commit/6b0154555ea449e71638d9277522d939f4977b5a))
- define property patterns in website and llms.txt ([ab5c564](https://codeberg.org/tjdavid/coralite/commit/ab5c5648af47949ae224621f79259dc43447a60a))

### ♻️ Code Refactoring

- Improve attribute and getter formatting in component fixtures (tests) ([3485f64](https://codeberg.org/tjdavid/coralite/commit/3485f641d9de7e9179f33d51c0f9a366db8c3a09))
- enforce read-only state access in getters (coralite) ([1c58aa7](https://codeberg.org/tjdavid/coralite/commit/1c58aa7d1b316329b6c1a72feac50b4b8aea4407))

### 💥 Breaking Changes

- upgrade Coralite API ([14326e0](https://codeberg.org/tjdavid/coralite/commit/14326e042c08388df6b6fdddfc6a12054e9dbdc2))

### 🔨 Other Changes

- tests: update E2E tests and core for defineComponent ([43d9567](https://codeberg.org/tjdavid/coralite/commit/43d95674341931c96f5ab722246a00dbdc54f0e8))


## v0.33.1

> Comparing `coralite-v0.33.0` to `HEAD`

**Summary:** 3 commits

### ✨ Features

- Include llms.txt in package files (coralite) ([ddcaa01](https://codeberg.org/tjdavid/coralite/commit/ddcaa01cae94eb6b0842ad10851d457d905be05c))

### 🐛 Bug Fixes

- prevent circular structure error during serialization and refactor utilities ([ecdcf9d](https://codeberg.org/tjdavid/coralite/commit/ecdcf9da39f1607773016ac75670f1e4793b5d69))

### 🧹 Chores

- update changelog to v0.33.0 (changelog) ([f7027ac](https://codeberg.org/tjdavid/coralite/commit/f7027ac4a8d02f33bb907e0fad7a9e82565f4ba6))


## v0.33.0

> Comparing `coralite-v0.32.0` to `HEAD`

**Summary:** 62 commits

### ✨ Features

- inject readiness script into component root (coralite) ([44faba4](https://codeberg.org/tjdavid/coralite/commit/44faba4247e048b3703fa348dd949b8e469075ec))
- infer client rootDir from caller context (plugin) ([f9d2f34](https://codeberg.org/tjdavid/coralite/commit/f9d2f34d3c2ef5fafae5cde35eb403c60d6f261c))
- add components processing capability (plugin) ([2d583d2](https://codeberg.org/tjdavid/coralite/commit/2d583d293e63ed3b958234a68b49a6b1b24c5eed))
- implement dynamic property evaluation and attribute synchronization for components ([c9a07ca](https://codeberg.org/tjdavid/coralite/commit/c9a07ca6489bee35119d8090ac6abb5259515ef3))
- implement reactive properties support for components with dynamic evaluation and attribute synchronization ([69ed04a](https://codeberg.org/tjdavid/coralite/commit/69ed04a828f79cc8c9e2e41e8c17dcb67192b4ab))
- add mitata micro-benchmarks suite for core architecture ([6169228](https://codeberg.org/tjdavid/coralite/commit/616922865c8d4e03fccd5a8f7ddd388aa5f97905))
- implement `_triggerPluginAggregateHook` for array aggregation ([8a43bdf](https://codeberg.org/tjdavid/coralite/commit/8a43bdf0c8b24ba931971a8d081fba365422a066))

### 🐛 Bug Fixes

- remove throwing error twice ([9bd4ca7](https://codeberg.org/tjdavid/coralite/commit/9bd4ca7d4e3df356c6b8e2f6caf381ec46d3729b))
- correct property typo, sanitize function conversions, and handle non-string results in defineComponent plugin ([110e52c](https://codeberg.org/tjdavid/coralite/commit/110e52c745bcac6211d7c89e2ba936892f6396b0))
- update async-performance benchmark ([c4f0819](https://codeberg.org/tjdavid/coralite/commit/c4f08197c1aff6160eb4223d18fe7056cfbfb2af))
- preserve token values in nested dependent components ([f9818f9](https://codeberg.org/tjdavid/coralite/commit/f9818f95556283050faa983b7e9fdca35f504c57))
- export ScriptImport type from coralite types ([dfdabc4](https://codeberg.org/tjdavid/coralite/commit/dfdabc404b9ff481a6b30c4eb1ee2f1ffd949c50))

### 📚 Documentation

- update all READMEs to V1 API and standardize Node.js requirements ([cfa3f97](https://codeberg.org/tjdavid/coralite/commit/cfa3f971f89c6cddbb5886abf0caca76a8b0c4b7))
- update client injection documentation (coralite) ([cde021b](https://codeberg.org/tjdavid/coralite/commit/cde021bd84d5d7d60bc25200203939d517493ea4))
- update documentation on data management paradigms and disable local web server in playwright config ([ec6d0b9](https://codeberg.org/tjdavid/coralite/commit/ec6d0b9b19f8d0dbc0f53651c43f446792c06bd2))
- standardize module property access from values to properties (coralite) ([004861c](https://codeberg.org/tjdavid/coralite/commit/004861cd90a912c28f82ca2591e71c31777117e9))
- refine README.md sections and hierarchy (coralite) ([0c0728e](https://codeberg.org/tjdavid/coralite/commit/0c0728e44cde93ad9e90c9a912ccf1db1a6a9dec))

### ♻️ Code Refactoring

- modularize _generatePages and update JSDoc imports ([a564485](https://codeberg.org/tjdavid/coralite/commit/a564485df858e8bd2e840fe7d0aef055158b0fe4))
- remove component parameter from internal engine functions ([8a23842](https://codeberg.org/tjdavid/coralite/commit/8a238427485181e17cf83cc2cd34e81211b1cd03))
- overhaul Coralite context architecture ([12bc4d9](https://codeberg.org/tjdavid/coralite/commit/12bc4d9fb0d2b17db259c42f8685acb245a10756))
- remove optional urlPathname from module definitions (coralite) ([dc84a26](https://codeberg.org/tjdavid/coralite/commit/dc84a26eb5ca199bfbd1849f22f30fb80cbb04dc))
- include page in component metadata (metadata) ([deb6a38](https://codeberg.org/tjdavid/coralite/commit/deb6a38b2a2c0bd14653b18a94e1d5d14e9151fe))
- improve component and page accessors (coralite) ([55a2389](https://codeberg.org/tjdavid/coralite/commit/55a2389ea03e20299fbb01a4b9d6538c6246eaf2))
- update llms documentation for clarity ([0da2df9](https://codeberg.org/tjdavid/coralite/commit/0da2df935dbab252483d2559f421e536452bc336))
- add pending hydration tracking to coralite ([30247b7](https://codeberg.org/tjdavid/coralite/commit/30247b70dc2a5f4e5c01f59840b7fc1792dca707))
- improve component loading error handling (coralite) ([7f5f6bf](https://codeberg.org/tjdavid/coralite/commit/7f5f6bfe123272213475cb8ccd4c4b7e0794a011))
- make component script functions synchronous and update mock plugin import path ([4d1b753](https://codeberg.org/tjdavid/coralite/commit/4d1b753356af9810f2fa4f1c536f6b43e6a779f9))
- simplify E2E test synchronization by removing redundant error handling and adding type ignore annotations ([be042ae](https://codeberg.org/tjdavid/coralite/commit/be042ae6cfc1a4d5531b1acb8af5eb5f193f421a))
- flatten plugin context by removing `helpers` namespace ([804503c](https://codeberg.org/tjdavid/coralite/commit/804503c7e3833fb4d008b34eede4db31b5763300))
- normalize formatting and indentation across component test fixtures ([b17d764](https://codeberg.org/tjdavid/coralite/commit/b17d764cd500a4b895e0e3300ec1f015ba7a560e))
- enforce reserved context keys in plugins and standardize code formatting across test fixtures ([b1c2721](https://codeberg.org/tjdavid/coralite/commit/b1c272179c21ccfe0779b689589ab8b934579035))
- remove redundant utility functions no longer used in codebase ([108fb74](https://codeberg.org/tjdavid/coralite/commit/108fb74e7c0d85613f421b74721e28903d6b06a6))
- rename script helpers to client context properties and simplify initialization logic ([0d23811](https://codeberg.org/tjdavid/coralite/commit/0d2381151fe71428b51e519c6f3e65b71d3181a4))
- remove extensive legacy e2e tests and optimize core testing infrastructure ([8abece7](https://codeberg.org/tjdavid/coralite/commit/8abece76399b5292deb9b58d6aea258665a2ece4))
- rename element to root in defineComponent plugin and preserve original data types for property values ([cb9b60a](https://codeberg.org/tjdavid/coralite/commit/cb9b60a9aa078d28b42415a366330ca1a790484d))
- migrate component scripts and properties to named exports for improved ESM resolution and module handling ([0053cf4](https://codeberg.org/tjdavid/coralite/commit/0053cf45aa407b5e4945d795ab150686003a9fb9))
- improve import compatibility, preserve function names in utils, and stabilize e2e test execution ([6080fbf](https://codeberg.org/tjdavid/coralite/commit/6080fbf544853c1e5de9243fe466b77780aa6068))
- replace page-related properties with a centralized global CoralitePage object ([2350ec8](https://codeberg.org/tjdavid/coralite/commit/2350ec82f65873a68d3fa80bcf57f8a142573dff))
- restructure page information and update context properties handling ([c797298](https://codeberg.org/tjdavid/coralite/commit/c797298d080910648e4082d4df4204078a7787df))
- update component architecture documentation to reflect the new properties/script API and serialization constraints. ([2b78bf4](https://codeberg.org/tjdavid/coralite/commit/2b78bf48ccf9e0cbf8f57bd4b97ca8a5365bfd64))
- clean up property token evaluation logic and update E2E tests to use Playwright locators ([4de37e3](https://codeberg.org/tjdavid/coralite/commit/4de37e3344fbccd2e0ab3dba14726a561f829acb))
- simplify defineComponent properties API and update module definitions ([0297feb](https://codeberg.org/tjdavid/coralite/commit/0297febc429df2b7b8f7a355bb79e8f893b5cbef))
- adjust script line offset calculation and update component system documentation ([c42bab4](https://codeberg.org/tjdavid/coralite/commit/c42bab4a4cfb4eb09aebed82b5b40f9d0d7c9535))
- simplify script extraction by removing redundant token/import parsing and consolidating property logic ([dd04d73](https://codeberg.org/tjdavid/coralite/commit/dd04d7316efdb07777d49b390b48a3f9d61c4608))
- update defineComponent to support dynamic property resolution and improved nested component extraction ([e9206a4](https://codeberg.org/tjdavid/coralite/commit/e9206a4b3fb0121ce3557cfb600162eeb0fa1f50))
- simplify script extraction by removing redundant tokens and imports processing logic ([4fb0523](https://codeberg.org/tjdavid/coralite/commit/4fb052379aee0de04a5bad29b5e0e6f16aa9046e))
- Update component definition syntax in tests (coralite) ([1342f20](https://codeberg.org/tjdavid/coralite/commit/1342f20fad9025aa12c995dab058c873af80ac4b))
- update test api (tests) ([65bea67](https://codeberg.org/tjdavid/coralite/commit/65bea678c37c560734544dc504f53be85b25eed0))
- update plugin API for client-side injection and helpers (llms) ([ae0e5fc](https://codeberg.org/tjdavid/coralite/commit/ae0e5fc14a8fd9a0d93e09f7450561c1d77a047e))
- rename 'values' to 'properties' in Coralite context ([8ecd469](https://codeberg.org/tjdavid/coralite/commit/8ecd469e93c4a3cd1fc551c28e521b0a389cca2d))
- rename module values to definitions across types ([365fa93](https://codeberg.org/tjdavid/coralite/commit/365fa93a32dc4ffee03dd7aa6931e47455e7f2f0))
- rename 'values' to 'properties' for context data ([f02287e](https://codeberg.org/tjdavid/coralite/commit/f02287e3eb8bdcc03a045d8d4c7507ca67209db0))
- transition plugin hooks to return state patches instead of mutating data (plugins) ([e56129f](https://codeberg.org/tjdavid/coralite/commit/e56129f9ef7cb4b0e6190b27a7cc3435f3b0abe8))

### ✅ Tests

- implement e2e test suite for imperative components, slots, client scripts, and error handling ([8c3f5fc](https://codeberg.org/tjdavid/coralite/commit/8c3f5fca0a76a2e965f06bc6555421b1631b3bbc))
- update e2e test fixtures, refactor shorthand method implementation, and disable webServer in Playwright config ([1d1e2a6](https://codeberg.org/tjdavid/coralite/commit/1d1e2a6285fda5cbae621b8dbbead09eeca4fd81))
- stabilize e2e tests, refactor shorthand methods, and update component loading logic ([b5399b7](https://codeberg.org/tjdavid/coralite/commit/b5399b7c8ecd2104dcd4f47ab66285747038ceaf))

### 🧹 Chores

- use pnpm for dev server command (coralite) ([dc2dae2](https://codeberg.org/tjdavid/coralite/commit/dc2dae267e1304ee810d40833ad9e2cd4d1b0229))
- prepare e2e refactor ([e0be1c5](https://codeberg.org/tjdavid/coralite/commit/e0be1c53a29d407b14001ffd2e7f37cd2c22640e))
- update playwright and node types dependencies (deps) ([aef71ed](https://codeberg.org/tjdavid/coralite/commit/aef71ed5b2955da2b9f046e7bfa531337b3f71b7))
- update license for coralite plugin scripts ([1157c8b](https://codeberg.org/tjdavid/coralite/commit/1157c8b48c35a09ca867817927124d1a674661c6))
- update license to MPL-2.0 ([f3cc59e](https://codeberg.org/tjdavid/coralite/commit/f3cc59e535b5a111038df6e590bb1b4ca558fb5b))
- update eslint configuration and fix linting issues ([861d7dd](https://codeberg.org/tjdavid/coralite/commit/861d7ddb27a6f24faaf0065a99c73f4aa2b0f373))


## v0.32.0

> Comparing `coralite-v0.31.7` to `HEAD`

**Summary:** 14 commits

### ✨ Features

- add deprecated `$urlPathname` property for legacy plugin compatibility (coralite) ([c6c203a](https://codeberg.org/tjdavid/coralite/commit/c6c203a5b095d7f25f4edf49a7361df0e75c04fe))
- dynamically extract and inject used globals into dev vm context ([1909968](https://codeberg.org/tjdavid/coralite/commit/1909968e358fadbfe0f6a7e28cab065d65d21136))
- add testing plugin and deterministic component counter (coralite) ([2e8306c](https://codeberg.org/tjdavid/coralite/commit/2e8306cd7bb49574c4ff3e592bdc9c8fcbf41971))

### 🐛 Bug Fixes

- deterministic initialization order for declarative client scripts in development ([6fe0fc9](https://codeberg.org/tjdavid/coralite/commit/6fe0fc936a32916c7b99f013cd3d83d266ec6383))
- extract page title from HTML custom elements ([bb9931c](https://codeberg.org/tjdavid/coralite/commit/bb9931ccaaf45a2ba202782f1b72e1a62168a9fc))
- switch plugin hook execution from parallel to sequential mode ([54b4949](https://codeberg.org/tjdavid/coralite/commit/54b49496766b0a453b75f76627d0846648f2c5f5))
- update metadata namespacing and add onPageUpdate support (plugin) ([8f9b92a](https://codeberg.org/tjdavid/coralite/commit/8f9b92aac3e17b6902a9091658900dcf49a21f82))
- escape backslashes in dom-serializer import path on windows (coralite) ([9ca736c](https://codeberg.org/tjdavid/coralite/commit/9ca736cc5c8d5010fdd356316dc21084e9f923ef))

### ⚡ Performance Improvements

- optimize object iterations and lookups in script-manager.js ([cd6390f](https://codeberg.org/tjdavid/coralite/commit/cd6390f14b0769c5f998fdff9809568378fd3535))

### 📚 Documentation

- document built-in page variables and update navigation ([91b829d](https://codeberg.org/tjdavid/coralite/commit/91b829d46616cc74e81970dd9b1b4f6c6711ad1e))
- update E2E testing docs with namespaced data-testid details ([de94b83](https://codeberg.org/tjdavid/coralite/commit/de94b830d99e42276a3a42d61ded09d3b41cc652))
- update llms.txt to match current codebase ([42d7ef9](https://codeberg.org/tjdavid/coralite/commit/42d7ef98db68d0d22e2d8f57c498a08082678ad9))

### 🧹 Chores

- remove redundant comment in metadata extraction logic ([2cf78c3](https://codeberg.org/tjdavid/coralite/commit/2cf78c3f10149fe73e9d11f43c2f2343994f70ea))

### 💥 Breaking Changes

- update built-in variables to use `page_*` prefix ([e8d1649](https://codeberg.org/tjdavid/coralite/commit/e8d1649e5fb30ff2c1ea5fade9d57026ae7e0db0))


## v0.31.7

> Comparing `coralite-v0.31.6` to `HEAD`

**Summary:** 4 commits

### 🐛 Bug Fixes

- remove deprecated `root` property and update type definitions ([5910e59](https://codeberg.org/tjdavid/coralite/commit/5910e5990a179ce5e342d6eeebed27ff558705a7))
- resolve client.imports relative to component file (script-manager) ([cc04d3a](https://codeberg.org/tjdavid/coralite/commit/cc04d3adc9c52227aaf96bd3fe9aaf6976c4428e))

### ♻️ Code Refactoring

- rename createPlugin to definePlugin (core) ([9e7cd1c](https://codeberg.org/tjdavid/coralite/commit/9e7cd1ccc611d51b4b76dd0153bcfce024be4e1c))

### 🧹 Chores

- refine JSDoc types in script.js to improve type safety and clarity ([664d203](https://codeberg.org/tjdavid/coralite/commit/664d2037f84ff7765b931d138c72db64ceba4c0e))


## v0.31.6

> Comparing `coralite-v0.31.5` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- avoid premature disconnectedCallback via innerHTML clear in Light DOM slots (core) ([076c3d1](https://codeberg.org/tjdavid/coralite/commit/076c3d1c2882cbfe792b92732a78f2ed225845d2))
- prevent recursive p-limit deadlock (html) ([520d338](https://codeberg.org/tjdavid/coralite/commit/520d338284294f8fedbe23fc33eb182fd7e57359))

### ✅ Tests

- add lifecycle race condition suite (e2e) ([8ef6524](https://codeberg.org/tjdavid/coralite/commit/8ef652490b8bb79d71defbaf3bed84f7a64f2e88))


## v0.31.5

> Comparing `coralite-v0.31.4` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- deeply clone default values and completely resolve esbuild shorthand serialization errors ([59c5655](https://codeberg.org/tjdavid/coralite/commit/59c5655a64f442f61661ddbaa991fc5c5068eab6))

### 📚 Documentation

- document hydration readiness hook for E2E testing stability ([b030c64](https://codeberg.org/tjdavid/coralite/commit/b030c64c4c155ef1a478a074b8b5d890d7ec3f9e))


## v0.31.4

> Comparing `coralite-v0.31.3` to `HEAD`

**Summary:** 7 commits

### 🐛 Bug Fixes

- use original name for validation and error messages (parse) ([6cf8841](https://codeberg.org/tjdavid/coralite/commit/6cf884134c7976e91b04e4cf6d4becd00acf91e7))
- resolve TypeError when accessing component.path in createComponentElement and extract utility functions ([31f19af](https://codeberg.org/tjdavid/coralite/commit/31f19afc480aa0ef7538e06c78be7dc02ae0a3d9))
- properly register generated scripts under the page path and resolve component slot bugs (coralite) ([ca0913b](https://codeberg.org/tjdavid/coralite/commit/ca0913b7eaa4dff183481af765a640cc5061210c))
- properly merge and populate dynamic imperative ref tokens (coralite) ([1524815](https://codeberg.org/tjdavid/coralite/commit/1524815cf980099d0b15f1a79766e0e540ea6ff9))
- use correct path from moduleComponent in script manager registration ([cc8b50f](https://codeberg.org/tjdavid/coralite/commit/cc8b50f20f35a4e8f518eb09e5c650c42c44a3a8))
- compute dynamic wrapper slots issue causing test timeout ([8272185](https://codeberg.org/tjdavid/coralite/commit/827218575db54dd47fd90ffd09d274e721c0c230))

### ♻️ Code Refactoring

- improve `registerComponent` logic and code structure ([728c434](https://codeberg.org/tjdavid/coralite/commit/728c4341c2397eecdd520c84268311c83b27da7b))


## v0.31.3

> Comparing `coralite-v0.31.2` to `HEAD`

**Summary:** 5 commits

### ✨ Features

- define CoraliteModuleTokenFunction (types) ([7f7243b](https://codeberg.org/tjdavid/coralite/commit/7f7243ba5a05c50da2c7696a73d9a9a60ceb3c5a))
- define CoraliteModuleSlotFunction (types) ([eced451](https://codeberg.org/tjdavid/coralite/commit/eced451678a7ab0bf89d0a879ccd12dad67fa3a9))
- implement client-side reactivity for computed slots in web components ([e8ffe19](https://codeberg.org/tjdavid/coralite/commit/e8ffe196b732f86d5d100a58dbaad982acf09289))

### 🐛 Bug Fixes

- allow imperative component tokens to remain reactive ([a0ca589](https://codeberg.org/tjdavid/coralite/commit/a0ca589f83e3914bf7a8c623e343d92638240e2d))
- correctly pass tokens to imperative components without client.script ([eca9494](https://codeberg.org/tjdavid/coralite/commit/eca94943ffaae42838b69fc8d745f23fc301e530))


## v0.31.2

> Comparing `coralite-v0.31.1` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- prevent parent components from overriding nested child component refs ([8b8a545](https://codeberg.org/tjdavid/coralite/commit/8b8a5452695c117b42d579407b5f0f0590c31590))
- set correct web component ref attribute value ([6c35557](https://codeberg.org/tjdavid/coralite/commit/6c3555792e2398ab134e6847eb900cf6f0983096))


## v0.31.1

> Comparing `coralite-v0.31.0` to `HEAD`

**Summary:** 1 commit

### ✨ Features

- emulate native slot projection for light dom web components ([5b43e83](https://codeberg.org/tjdavid/coralite/commit/5b43e835adee0acb450b62d78e584aac7ecfbc2f))


## v0.31.0

> Comparing `coralite-v0.30.0` to `HEAD`

**Summary:** 3 commits

### 🐛 Bug Fixes

- apply scoped style wrapper to dynamic web components (client) ([3c6998d](https://codeberg.org/tjdavid/coralite/commit/3c6998d5f2545cfc893056d4f9ba91666e7c38fd))
- prevent double export default in script fallback ([1006ea3](https://codeberg.org/tjdavid/coralite/commit/1006ea36bfc666ca7332f97776cc5e22e0d8a741))
- scope CSS within web components inside Light DOM (coralite) ([d4f170a](https://codeberg.org/tjdavid/coralite/commit/d4f170a2012ab4c06941322b98496f9828a3b091))


## v0.30.0

> Comparing `coralite-v0.29.5` to `HEAD`

**Summary:** 13 commits

### 🐛 Bug Fixes

- improve error messages for invalid custom elements and parsing errors ([041421d](https://codeberg.org/tjdavid/coralite/commit/041421dd4a2c29c660e0c317e288034a0a59e1a2))
- update Coralite instance to use internal handleError ([cb80447](https://codeberg.org/tjdavid/coralite/commit/cb80447dc32fa959637063405292966f20947c47))
- prevent duplicate task deletion on build error handling ([aa9fa6e](https://codeberg.org/tjdavid/coralite/commit/aa9fa6edaa2b397ee2662963a40da90029455563))
- E2E test flakiness and globalAbortController for declarative components ([15b4e47](https://codeberg.org/tjdavid/coralite/commit/15b4e472ce5cdd4e7e86bb54befc6aacd3ccb066))
- properly lazy-load declarative component dependencies without eager bundling ([b57b7e9](https://codeberg.org/tjdavid/coralite/commit/b57b7e9c0d876991d9ba156b46b30174c6a47257))
- automatically instantiate declarative components inside imperative components shadow DOM ([e506c04](https://codeberg.org/tjdavid/coralite/commit/e506c04dfe61a21ed30e7376243fbdf48d6fe5fe))
- make web component values property private (coralite) ([41706e0](https://codeberg.org/tjdavid/coralite/commit/41706e0785e97ec55ad44d376e5efbbcb2341ecf))

### ⚡ Performance Improvements

- optimize HTML loading and framework initialization ([1ecb3c1](https://codeberg.org/tjdavid/coralite/commit/1ecb3c1e42f97a213349e2f9cae80c42ed0a7500))

### 📚 Documentation

- update documentation for coralite internal handleError method ([2a10ec1](https://codeberg.org/tjdavid/coralite/commit/2a10ec1dba4188f3c1e915842e6c7ca4df098975))

### ♻️ Code Refactoring

- unified structured error and warning handling ([d8b59ce](https://codeberg.org/tjdavid/coralite/commit/d8b59ce88fd196b02b0bee8e878edc43de6d4b21))
- Remove expensive global MutationObserver for component loading ([c611677](https://codeberg.org/tjdavid/coralite/commit/c61167723830c7dc7c6483e0e6229ee3b7ddce29))
- Replace expensive global MutationObserver with eager loading ([2dff272](https://codeberg.org/tjdavid/coralite/commit/2dff27254200ddf7c2c309a8cdd04abb16f2304a))

### 🧹 Chores

- remove trailing newline before return statement in coralite.js ([fc38a47](https://codeberg.org/tjdavid/coralite/commit/fc38a479cfcfe018dac0ea9d51f72468c02f8420))


## v0.29.5

> Comparing `coralite-v0.29.4` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- provide AbortSignal | null to component context (coralite) ([cffbd8c](https://codeberg.org/tjdavid/coralite/commit/cffbd8c515f80c422544bdee146388062271ba37))


## v0.29.4

> Comparing `coralite-v0.29.3` to `HEAD`

**Summary:** 6 commits

### ✨ Features

- implement AbortSignal pattern for web component lifecycle ([9d823e5](https://codeberg.org/tjdavid/coralite/commit/9d823e5e709797ed706e1fac0401d51c17655824))

### 📚 Documentation

- update `AbortSignal` injection and helper currying updates. ([97c8053](https://codeberg.org/tjdavid/coralite/commit/97c8053705749c777bc346a453885512eb84dbec))

### ✅ Tests

- decouples test environment from standard CLI ([3b5c8c5](https://codeberg.org/tjdavid/coralite/commit/3b5c8c5300d3fe69c1e6ddc8d862cd1954bbf020))
- cover signal ([c3b6342](https://codeberg.org/tjdavid/coralite/commit/c3b63428d627c8309e96c013a2b744af54d8548b))

### 🧹 Chores

- remove unused path and module imports in script-manager.js ([9a00f57](https://codeberg.org/tjdavid/coralite/commit/9a00f573638c3bbd6935c4348b4225adcb3bc810))

### 🔨 Other Changes

- efactor: transition web component rendering from regex to AST with dom-serializer ([4b750bf](https://codeberg.org/tjdavid/coralite/commit/4b750bfb07a504ca44a295402c5a135b493bbfdd))


## v0.29.3

> Comparing `coralite-v0.29.2` to `HEAD`

**Summary:** 13 commits

### ✨ Features

- enforce deterministic asset hashing and deduplicate rendering pipeline (coralite) ([8248ae1](https://codeberg.org/tjdavid/coralite/commit/8248ae155bb24d5ff6da8e3e74233ef43010221b))

### 🐛 Bug Fixes

- enable native browser module resolution in esbuild (script-manager) ([92d729c](https://codeberg.org/tjdavid/coralite/commit/92d729c3e6a51f18a6783c2c3da593875254c65e))
- map CLI mode to Coralite environment mode (scripts) ([45cb00a](https://codeberg.org/tjdavid/coralite/commit/45cb00ababa5447de68c9c96bd92a545521816ba))
- migrate node polyfill plugin to active library (script-manager) ([870e876](https://codeberg.org/tjdavid/coralite/commit/870e8769bb7fa012db340ac4e1a8adb6ca5564e2))
- handle node built-in modules during local resolution (script-manager) ([60a0ba9](https://codeberg.org/tjdavid/coralite/commit/60a0ba915c3cbb2c139dbf6a5738b40fab5460e0))
- resolve static assets relative to project root (coralite) ([a522802](https://codeberg.org/tjdavid/coralite/commit/a522802eb6b557d46fc175906e29c6aea9fcf312))
- resolve missing asset chunks on nested pages with absolute base URL and explicit assets/js dir ([3fec2e0](https://codeberg.org/tjdavid/coralite/commit/3fec2e09151d12d5c5e9fe75f44484a08ac0c778))
- explicit module exports (coralite) ([46fd07e](https://codeberg.org/tjdavid/coralite/commit/46fd07efd166c1ba50f5b522056cfe5bbf828275))

### 📚 Documentation

- clarify refs plugin resolution ([509ad88](https://codeberg.org/tjdavid/coralite/commit/509ad88b60cc7e0d12c33d84c18e89fe97122d33))

### 🎨 Styles

- normalize whitespace in node-builtins test fixture ([01e9b62](https://codeberg.org/tjdavid/coralite/commit/01e9b621b16f9441f2620446b5e102a81d937bc2))

### 🧹 Chores

- update asset output paths to .coralite/assets/css and .coralite/assets/js ([2de3966](https://codeberg.org/tjdavid/coralite/commit/2de3966841ba81d421496926794d4deaa270c223))
- remove unused import in coralite.js ([c87772c](https://codeberg.org/tjdavid/coralite/commit/c87772ce25bbdbfbb3d17cfa49c6781548e6ac48))
- add @types/node dependency to coralite package.json ([7974174](https://codeberg.org/tjdavid/coralite/commit/7974174bc3f90d1c16f6e712ff30a4cfef060566))


## v0.29.2

> Comparing `coralite-v0.29.1` to `HEAD`

**Summary:** 3 commits

### ✨ Features

- allow plugin client helpers phase 1 to be async ([4d1c2d5](https://codeberg.org/tjdavid/coralite/commit/4d1c2d550450899f41dc8e6c36e6594285bde571))

### 🧹 Chores

- refactor script manager helpers to support async operations ([25d4883](https://codeberg.org/tjdavid/coralite/commit/25d48833ffaf26e04ac992c2e0393b40be640f1a))
- update llms.txt with critical directives and architectural clarifications ([4a6687b](https://codeberg.org/tjdavid/coralite/commit/4a6687b01e32f93f3da380c1c9431552fdef37ba))


## v0.29.1

> Comparing `coralite-v0.29.0` to `HEAD`

**Summary:** 2 commits

### 🐛 Bug Fixes

- update whitespace in reactive-token-parent test fixture to ensure consistent formatting ([566b68b](https://codeberg.org/tjdavid/coralite/commit/566b68bbc363e5ae44f8db9adb201f54dffdd2f0))
- implement reactive token replacement in imperative web components ([b7bf443](https://codeberg.org/tjdavid/coralite/commit/b7bf44394769b6393b1f62229ff2a5ff6b1e3651))


## v0.29.0

> Comparing `coralite-v0.28.5` to `HEAD`

**Summary:** 10 commits

### ✨ Features

- implement recursive imperative component dependency resolution and bundling ([51d55c4](https://codeberg.org/tjdavid/coralite/commit/51d55c4525dca517a1097b43d37f21b8353925f3))
- update plugin client helpers API to two-phase execution (script-manager) ([0aa9e90](https://codeberg.org/tjdavid/coralite/commit/0aa9e901648edcb507b056890c5aeeaf99eb1857))
- add E2E tests for imperative component hydration and shared state ([edbdaff](https://codeberg.org/tjdavid/coralite/commit/edbdaff019b77874a12ba9ea0809369f5fb70699))

### 🐛 Bug Fixes

- add missing newline in script-manager.js context assignment to ensure proper code formatting ([476db43](https://codeberg.org/tjdavid/coralite/commit/476db434de6e5545c6aaee749b95ac4513a131e7))

### 📚 Documentation

- update llms.txt with latest framework changes ([f767914](https://codeberg.org/tjdavid/coralite/commit/f7679143f4970b275ab90fe63307d35bf52f981f))

### ♻️ Code Refactoring

- preserve ref attribute uniqueness instead of relying on id ([4f01629](https://codeberg.org/tjdavid/coralite/commit/4f01629873fe60d5e9d7615e7f13bcab38d306e0))
- completely remove standalone components feature (coralite) ([142d9aa](https://codeberg.org/tjdavid/coralite/commit/142d9aae1be9527febd47b384a7768228c0cdc7f))
- rename Document types to Component globally ([7a5db39](https://codeberg.org/tjdavid/coralite/commit/7a5db399a8589e774dcb9b233595d583bb3b9440))

### ✅ Tests

- update ScriptManager test cases to use new object-based API signature ([ecb96e7](https://codeberg.org/tjdavid/coralite/commit/ecb96e771108397c06824671fb66dd4a71615d41))

### 🧹 Chores

- remove unused tests ([dd988a7](https://codeberg.org/tjdavid/coralite/commit/dd988a7773410436c9e3ece9f7c03119707747c2))


## v0.28.5

> Comparing `coralite-v0.28.4` to `HEAD`

**Summary:** 2 commits

### 📚 Documentation

- enhance Static Assets Plugin documentation with local path support and WASM details ([96d7726](https://codeberg.org/tjdavid/coralite/commit/96d7726977584b4491302e7876ce476e053706c8))

### 🔨 Other Changes

- revert(feat (build)): disable tree shaking in script manager compilation ([d5ec771](https://codeberg.org/tjdavid/coralite/commit/d5ec771bd1111d586596a4aaae217274bc31c3b6))


## v0.28.4

> Comparing `coralite-v0.28.3` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- update staticAssetPlugin to support explicit src and fallback resolution ([55cb5be](https://codeberg.org/tjdavid/coralite/commit/55cb5be34420d16436d7cede264cd5a3170d1a41))


## v0.28.3

> Comparing `coralite-v0.28.2` to `HEAD`

**Summary:** 5 commits

### ✨ Features

- add --assets option to copy static files during build (build) ([bd166da](https://codeberg.org/tjdavid/coralite/commit/bd166da7b194074a4ad1f7d3bbec3c2e98407cbb))
- add static asset plugin support for copying package assets during build (core) ([cab4a3e](https://codeberg.org/tjdavid/coralite/commit/cab4a3e6bad6a53ab03ab7de4c005ee0ee7cd8ec))

### 📚 Documentation

- add JSDoc comments to static asset plugin function ([634c628](https://codeberg.org/tjdavid/coralite/commit/634c628861f5a0fd5b1d9f9d14b8a9977667f45b))

### ♻️ Code Refactoring

- asset parsing to support flexible package:path:dest format ([4623f1c](https://codeberg.org/tjdavid/coralite/commit/4623f1c80eba34c83df915f27ddc2bfb38e3986d))

### ✅ Tests

- add e2e coverage for staticAssetPlugin (coralite) ([5cf9b1b](https://codeberg.org/tjdavid/coralite/commit/5cf9b1bb14b803640df785e77b8be3d046e4a6b8))


## v0.28.2

> Comparing `coralite-v0.28.1` to `HEAD`

**Summary:** 10 commits

### ✨ Features

- implement staticAssetPlugin for handling binary dependencies ([ebc09d4](https://codeberg.org/tjdavid/coralite/commit/ebc09d4d20e3b92d1e199d9b99f7d0007b61aefb))

### 📚 Documentation

- clarify dynamic component data passing and ref compilation patterns ([ca461ef](https://codeberg.org/tjdavid/coralite/commit/ca461ef53fbc3f2a190ae3bbf02da16aec479ee6))
- document Refs Plugin DOM output and testing patterns ([af9e917](https://codeberg.org/tjdavid/coralite/commit/af9e9172f6326fd32f475b345dc104d2ba091d00))
- fix newline ([da73885](https://codeberg.org/tjdavid/coralite/commit/da7388598d23c843cf939eb05e6c5aac6c55567a))
- clarify cross-component import rules for llms.txt ([09d336f](https://codeberg.org/tjdavid/coralite/commit/09d336fb81ddee572578d2deff50703c735f7232))
- add comprehensive LLM documentation for Coralite framework architecture ([31d04aa](https://codeberg.org/tjdavid/coralite/commit/31d04aaa5b4de31bf0da7f1f8ec9f55828596b64))
- clarify client-side execution context in module definitions and types ([cdb228f](https://codeberg.org/tjdavid/coralite/commit/cdb228fbd323d9cf70410ecb4adf054845e65f5f))

### ♻️ Code Refactoring

- make coralite save method use internal options ([8eda84c](https://codeberg.org/tjdavid/coralite/commit/8eda84cc2063d94465a496dd61a8351b108eb95c))
- rename llm.md to llms.txt ([f73641f](https://codeberg.org/tjdavid/coralite/commit/f73641f0c7b4172b7ba625d4c2697c276352be85))

### 🧹 Chores

- document Static Assets Plugin for binary dependencies in llms.txt ([77abc7f](https://codeberg.org/tjdavid/coralite/commit/77abc7f75fa86530ba77d5bccc62c95198815313))


## v0.28.1

> Comparing `coralite-v0.28.0` to `HEAD`

**Summary:** 1 commit

### 🐛 Bug Fixes

- correctly resolve relative path for standalone component imports (script-manager) ([a7f4875](https://codeberg.org/tjdavid/coralite/commit/a7f4875b89e2b7c1b5badc59a6ca23ddd1ec87c7))


## v0.28.0

> Comparing `coralite-v0.27.0` to `HEAD`

**Summary:** 11 commits

### ✨ Features

- implement dynamic attribute binding and token replacement in generated web components ([4a4d22f](https://codeberg.org/tjdavid/coralite/commit/4a4d22f20bfff90698b97a1a742c5768774f4353))
- refactor standalone component tests to use dynamic HTML injection ([19a3523](https://codeberg.org/tjdavid/coralite/commit/19a35234667e960baf66b77ac3380ca2f1a30441))
- expand E2E coverage for standalone Web Components (tests) ([f53ec32](https://codeberg.org/tjdavid/coralite/commit/f53ec320074f485dc8ff45965f9de1340649516b))

### 🐛 Bug Fixes

- update test assertions to match esbuild's JSON key formatting in pluginImports output ([16f51fd](https://codeberg.org/tjdavid/coralite/commit/16f51fd5e15121f0556e355003f25ffd9bd87362))
- update component import specifier in standalone-wrapper fixture (tests) ([f80391a](https://codeberg.org/tjdavid/coralite/commit/f80391a4198ebaf78d5d3340eefad75c8087fc70))
- unconditionally build standalone components with .js extension ([236cead](https://codeberg.org/tjdavid/coralite/commit/236cead5ec79192ca305222f9138910b7806696f))

### 📚 Documentation

- clarify terminology in Coralite README from templates to components ([8b8f31b](https://codeberg.org/tjdavid/coralite/commit/8b8f31b3f3438a87fbd934baedbd30da02f57d5f))
- simplify CLI installation and update option names ([4474b84](https://codeberg.org/tjdavid/coralite/commit/4474b8438c808252f11d410464b21bde3eb02062))

### ♻️ Code Refactoring

- standardise JavaScript formatting and remove trailing whitespace ([d2f36e9](https://codeberg.org/tjdavid/coralite/commit/d2f36e97dac5f6fb0d6da87f0c76eaf165b34553))
- rename `relDir` to `relativeDir` for consistency in coralite.js ([51cb2e2](https://codeberg.org/tjdavid/coralite/commit/51cb2e2959b4a1cd70c650758e65654cfdc0decd))
- improve standalone component E2E tests and assertions ([0241ab9](https://codeberg.org/tjdavid/coralite/commit/0241ab9fd98fe64290855cc28376abca9129340c))


## v0.27.0

> Comparing `coralite-v0.26.0` to `HEAD`

**Summary:** 19 commits

### ✨ Features

- allow `skipRenderByAttribute` and `ignoreByAttribute` to accept string or object arrays ([a9686cd](https://codeberg.org/tjdavid/coralite/commit/a9686cdb877e685c6099e642744b68789b5ede12))
- fix standalone web components client-side import resolution ([df4e3fe](https://codeberg.org/tjdavid/coralite/commit/df4e3fe0505c45b31e6dc975dc39e2975e147cef))
- extract client.imports from AST for standalone component generation ([ccf64f1](https://codeberg.org/tjdavid/coralite/commit/ccf64f1cbcbe0c9dbbac57739fba733e26eabee5))
- bypass transformCSS and remove mock DOM ([022a762](https://codeberg.org/tjdavid/coralite/commit/022a762c9306535cc02a96210c1a5970e86b3a5e))
- add E2E tests for standalone web components and custom elements (tests) ([20ebcfd](https://codeberg.org/tjdavid/coralite/commit/20ebcfd097f9967fe467290bb6e9bf285a3f551c))
- add rudimentary text token replacement for user script payloads ([5d00e07](https://codeberg.org/tjdavid/coralite/commit/5d00e074e33601f0eaa5922938edfcbcd229f811))
- add optional callback transformation for standalone component generation ([443057f](https://codeberg.org/tjdavid/coralite/commit/443057ff70f198aae8a7ed9850b6c2fa1245e655))
- normalize standalone output parameter in constructor (coralite) ([0a40abf](https://codeberg.org/tjdavid/coralite/commit/0a40abf2f843944191d9943a3d6fc2114881757e))
- add --standalone option for client-side web component output directory ([fc761a3](https://codeberg.org/tjdavid/coralite/commit/fc761a3a9ee19dbbec76934a9a9708f6741c9236))
- extract and set $lang from html lang attribute in head (metadata) ([cdaefcd](https://codeberg.org/tjdavid/coralite/commit/cdaefcd291a2c7f9ea544af3b1b759dcb9a56baf))

### 🐛 Bug Fixes

- standalone components not firing e2e tests. ([b52bc5f](https://codeberg.org/tjdavid/coralite/commit/b52bc5f0efb4ef5eeb1a9fb75a0a4565efb07297))
- standalone Web Components so that CSS is unscoped correctly ([9c9c9c5](https://codeberg.org/tjdavid/coralite/commit/9c9c9c5d1738078f4bf6743721adbdc111cf982f))

### 🎨 Styles

- expands abbreviated variable names ([0e644c4](https://codeberg.org/tjdavid/coralite/commit/0e644c45ea437eb8f81df0785e793822512707d4))

### ♻️ Code Refactoring

- move fixture templates to components dir ([70103cc](https://codeberg.org/tjdavid/coralite/commit/70103cc98145aab641f695264fe204b0c43ebe67))
- the refs plugin to assign ref values directly to the `id` ([4271556](https://codeberg.org/tjdavid/coralite/commit/427155649cdab380aba61e37e35085f080ca4893))

### ✅ Tests

- test for current-language support (meta) ([830b337](https://codeberg.org/tjdavid/coralite/commit/830b337cd816d0edca0112574b96e1fb3ec83c9a))

### 🧹 Chores

- update coralite build-html script with standalone and skip-render flags ([a737532](https://codeberg.org/tjdavid/coralite/commit/a737532bb08493c3a3f97fe9c5a0d454e931b016))

### 💥 Breaking Changes

- rename "templates" to "components" across the public API ([8ea8764](https://codeberg.org/tjdavid/coralite/commit/8ea876488a8e5a88d7c8edee1dbc42d30d76ab7b))

### 🔨 Other Changes

- feat!(coralite): implement standalone client-side components with breaking API changes ([533ea3d](https://codeberg.org/tjdavid/coralite/commit/533ea3dae4f1d7a6cf1fa4a5b1dbdb76bfdc788e))


## v0.26.0

> Comparing `coralite-v0.25.0` to `HEAD`

**Summary:** 3 commits

### ✨ Features

- rename script plugin to client and move setup to frontend bundle (script-manager) ([6f96075](https://codeberg.org/tjdavid/coralite/commit/6f960750d836faadb5df3e2d0e4e2572063eea0c))

### ♻️ Code Refactoring

- migrate from script to client config (test-script-plugin) ([aef12a9](https://codeberg.org/tjdavid/coralite/commit/aef12a9097bf95b19d361c419d72a7c6ff9924cb))
- rename IgnoreByAttribute type to Attribute ([241d91a](https://codeberg.org/tjdavid/coralite/commit/241d91a45a9aa0c848f203b39a29be83cbf9c6e6))


## v0.25.0

> Comparing `coralite-v0.24.0` to `HEAD`

**Summary:** 5 commits

### ✨ Features

- add skipRenderByAttribute option to parse but exclude elements from render ([2a0a91c](https://codeberg.org/tjdavid/coralite/commit/2a0a91c7c3155bf467544c19c75975221b5b0eb3))
- add E2E tests for client and plugin imports with ESM bundler format ([475fbef](https://codeberg.org/tjdavid/coralite/commit/475fbef19015bdbda915edd966eade880f42394a))
- add onBeforePageRender and onBeforeBuild plugin hooks ([c18ddaf](https://codeberg.org/tjdavid/coralite/commit/c18ddafcb66a1ebb4cacc6e36111595c706e4770))

### 🐛 Bug Fixes

- change build format to ESM and exclude HTTP(S) from bundling (script-manager) ([764ba6b](https://codeberg.org/tjdavid/coralite/commit/764ba6ba2f15dba2ac751b1764f489a336ff0f4f))

### ♻️ Code Refactoring

- rename onBuildComplete hook to onAfterBuild ([0ad170f](https://codeberg.org/tjdavid/coralite/commit/0ad170f6f5f1b372222c7af6eea222180949b90a))


## v0.24.0

> Comparing `coralite-v0.23.0` to `HEAD`

**Summary:** 26 commits

### ✨ Features

- add plugin configuration support to script compilation (script-manager) ([f27be00](https://codeberg.org/tjdavid/coralite/commit/f27be000f61eb1ffc533025296f8ee7cc8cfd884))
- add validation for script.config property (plugin) ([eabe015](https://codeberg.org/tjdavid/coralite/commit/eabe0152c05234de864a23cb493e18446bfcddde))
- add namespaceExport support and improve import validation ([dc22603](https://codeberg.org/tjdavid/coralite/commit/dc22603847370652e8e0d659e63fbc5e80a5cfd7))
- add validation for script imports and improve script module handling (plugin) ([879ad33](https://codeberg.org/tjdavid/coralite/commit/879ad3368cf2a3fd317b5c2df820a292863b3e61))
- add benchmark suite for Coralite build modes ([c34a508](https://codeberg.org/tjdavid/coralite/commit/c34a508680ad5eb0b3071fbe80a2b8975685d412))
- add unit test for module resolution in development mode ([af7fbbb](https://codeberg.org/tjdavid/coralite/commit/af7fbbb969534aca29e64b0116d3aa302784b0f7))
- introduce development and production build modes ([02a1b7a](https://codeberg.org/tjdavid/coralite/commit/02a1b7a3f80f3139e69f7fd2bde60e483cafbe10))
- add sourcemap to defineComponent client side script ([394f8e0](https://codeberg.org/tjdavid/coralite/commit/394f8e0358df28fbb14f0a0c9f9f25825c77fa52))
- improve script compilation and add source mapping (script-manager) ([b5aa2de](https://codeberg.org/tjdavid/coralite/commit/b5aa2de0ae8355180e8983648f24735459dcd82b))
- add onBuildComplete hook for build lifecycle events ([f0012fe](https://codeberg.org/tjdavid/coralite/commit/f0012feeb9ae59699acad370ee1f85db5899b7b1))

### 🐛 Bug Fixes

- correct sourcemap test assertions to use proper source index ([5179dd6](https://codeberg.org/tjdavid/coralite/commit/5179dd6c70f1b09fab563dc3a117a10e7a521f6c))
- correct helper iteration and inject imports into context (script-manager) ([d8d1fae](https://codeberg.org/tjdavid/coralite/commit/d8d1faef89cfd147a88a36c9f70f8b74da37ccca))
- add mode option to Coralite initialization in sourcemap tests ([5b1c04f](https://codeberg.org/tjdavid/coralite/commit/5b1c04faacb31c92f5fe9a67e0ce889d1d75fac8))
- resolve dynamic import relative to template file ([1f50dbf](https://codeberg.org/tjdavid/coralite/commit/1f50dbf6b92e8f0fd8d6177fb4361ef4397d806a))
- export core plugins from main entry point ([bd53216](https://codeberg.org/tjdavid/coralite/commit/bd53216099f2f83787176f6e2c4553a037b7e574))
- preserve HTML entities in parsing and rendering ([5298814](https://codeberg.org/tjdavid/coralite/commit/52988142f32374a96249549da83ae02f61ecd95a))
- prevent prototype pollution in storage objects (collection) ([e05418d](https://codeberg.org/tjdavid/coralite/commit/e05418d92da16e7f56a2109f71cbd8dd5e153645))

### 📚 Documentation

- update README with plugin documentation details ([23894a2](https://codeberg.org/tjdavid/coralite/commit/23894a26d5dedf72e68fdd786631c07569417c66))
- refactor: consolidate JSDoc callback descriptions into single line ([1e54cf7](https://codeberg.org/tjdavid/coralite/commit/1e54cf700c170878425f8eb10ebcea1a8ef590fc))

### ♻️ Code Refactoring

- restructure defineComponent API for client/server separation ([7f079f2](https://codeberg.org/tjdavid/coralite/commit/7f079f25c56f2e917d135a915c5d169a815dfa27))
- update test assertions to reflect new scriptModules structure (script-manager) ([02fbf9c](https://codeberg.org/tjdavid/coralite/commit/02fbf9c37a459cf9f0ecaadc8dd867c2b6dd9f84))
- extract script parsing logic into utils ([b5301d8](https://codeberg.org/tjdavid/coralite/commit/b5301d807e974834449bafd187714eb46219715b))

### ✅ Tests

- add e2e test for script plugin configuration ([067ac6a](https://codeberg.org/tjdavid/coralite/commit/067ac6a7c09f04fa1ac35cace701f09e39e76ecd))
- add unit tests for config injection into helper context (script-manager) ([1039c05](https://codeberg.org/tjdavid/coralite/commit/1039c050ac02d90239c8e2ef79f45a31f16a601b))
- add unit tests for script extraction and sourcemap generation ([ddab7b3](https://codeberg.org/tjdavid/coralite/commit/ddab7b3b5ca10a7967e370d50631285d54e78bdc))
- add unit test for source map generation (sourcemap) ([40e0b57](https://codeberg.org/tjdavid/coralite/commit/40e0b570a909f20e6e15f43437892deac5d816a4))


## v0.23.0

> Comparing `coralite-v0.22.1` to `HEAD`

**Summary:** 7 commits

### ✨ Features

- add onAfterPageRender plugin hook ([56f7421](https://codeberg.org/tjdavid/coralite/commit/56f742185dd7ee4a94d7b7a1cdd3d2b620286655))
- normalize slot component attributes to camelCase ([5a3a203](https://codeberg.org/tjdavid/coralite/commit/5a3a203e557612de0cf1d157a8d7607caa732665))

### 🐛 Bug Fixes

- update homepage URL from .io to .dev ([a83c431](https://codeberg.org/tjdavid/coralite/commit/a83c431b3f34dd8c90e2600671a78a1fc05a3ac9))
- pass fully merged results to token functions and processor ([479efef](https://codeberg.org/tjdavid/coralite/commit/479efef995ef764197d898b2ea9dacffdb896519))
- update slot references when cloning nodes ([e7d27c8](https://codeberg.org/tjdavid/coralite/commit/e7d27c8c1a9fca0601fcbab8d5db4d9b62b33812))

### ♻️ Code Refactoring

- reorganize type definitions by domain ([27a76df](https://codeberg.org/tjdavid/coralite/commit/27a76dfab1912e411465849e439f300669da91b8))

### 🔨 Other Changes

- types: add type definitions for Coralite plugin system ([1ff954a](https://codeberg.org/tjdavid/coralite/commit/1ff954a0ca080dd97d900049d30c6ec6cc751bf2))


## v0.22.1

> Comparing `coralite-v0.21.0` to `HEAD`

**Summary:** 22 commits

### ✨ Features

- expose page title to available values (plugins) ([0a71ce4](https://codeberg.org/tjdavid/coralite/commit/0a71ce4cdc44a7b0d4d0230700378e7c862bb663))
- add renderContext parameter to evaluation context ([216d342](https://codeberg.org/tjdavid/coralite/commit/216d3427a4a8f3b9cab3f4dae23b0c81caffc4e0))
- implement scoped style support for components ([0589108](https://codeberg.org/tjdavid/coralite/commit/0589108027a02f28e00e053bb908607bd258e282))
- add options parameter to transform method for serialization control ([11fab18](https://codeberg.org/tjdavid/coralite/commit/11fab182866458cdbbf118192b2848a13e253695))
- expose transform method to context source for plugin rendering ([bb6d4eb](https://codeberg.org/tjdavid/coralite/commit/bb6d4eb7302dae790a773490903829a6748976d9))
- add cloneDocumentInstance utility for safe document mutation ([b414461](https://codeberg.org/tjdavid/coralite/commit/b414461586f06d06bfde3144bb39999e1aa75afe))
- add concurrent rendering support with build-scoped render queues ([2658f96](https://codeberg.org/tjdavid/coralite/commit/2658f9607b3f757c12ce278668b74b255f68bfb3))
- add publishConfig to package.json files for public access and provenance ([a634901](https://codeberg.org/tjdavid/coralite/commit/a634901d5c79c6230b3e13c8c21c0fec3c54e1d2))
- switch test browser from Firefox to Chromium (playwright) ([093ba6b](https://codeberg.org/tjdavid/coralite/commit/093ba6b7b7e22d032d9a435aa92b71354a82b7e4))
- add server extension hook to plugin configuration (plugin) ([78ada4a](https://codeberg.org/tjdavid/coralite/commit/78ada4a0c4562575eb5ed5996d8e7ee996cecf38))

### 🐛 Bug Fixes

- add missing contextId to custom element rendering for token values ([c68ff17](https://codeberg.org/tjdavid/coralite/commit/c68ff17781100f3986106ec7b994b19c57f56252))
- pass index to createComponent in processTokenValue (define-component) ([e36b81a](https://codeberg.org/tjdavid/coralite/commit/e36b81ac6cc39fc84d04d1df80421a3a67249684))
- remove unnecessary context binding in plugin evaluation ([4a39fc4](https://codeberg.org/tjdavid/coralite/commit/4a39fc4baa4110005ee2da93468ee2363c72648e))
- expose pages collection to plugins during initialization ([a396920](https://codeberg.org/tjdavid/coralite/commit/a396920dc3b572516ed5e0c7bf63b2cfe5d0b19b))

### ♻️ Code Refactoring

- revise defineComponent tests to improve coverage and clarity ([135a2b1](https://codeberg.org/tjdavid/coralite/commit/135a2b1fa7071867e75b07ab0950f3ea9329142f))
- unify component style system and add automatic CSS transformation ([760cf8e](https://codeberg.org/tjdavid/coralite/commit/760cf8e1883f9d67210aee3e40eb80a1e599d9dc))
- rename locals parameter to values in _generatePages ([347037e](https://codeberg.org/tjdavid/coralite/commit/347037ee65871e13b7ed9695270afd78d706709e))
- optimize context handling and plugin binding ([051b201](https://codeberg.org/tjdavid/coralite/commit/051b201557216c666ef4708560c2a3356ed50710))

### ✅ Tests

- remove e2e tests for styles since unit covers it ([b54cdb8](https://codeberg.org/tjdavid/coralite/commit/b54cdb8575252888a62036555406f6796c3e5145))

### 🧹 Chores

- remove publishConfig from package.json files ([180e5f5](https://codeberg.org/tjdavid/coralite/commit/180e5f524e976547fec51f0128f7688c96d5df4d))
- remove old changelog and update plugin configuration ([c051b72](https://codeberg.org/tjdavid/coralite/commit/c051b720adb08a2d4ff5e0fd466443ea94b0cf3f))

### 🔨 Other Changes

- release(coralite): version 0.22.0 ([84a8ffa](https://codeberg.org/tjdavid/coralite/commit/84a8ffa147fbc61cf44c9e36db8aa11cef6c4690))


## v0.22.0

> Comparing `coralite-v0.20.1` to `HEAD`

**Summary:** 28 commits

### ✨ Features

- expose page title to available values (plugins) ([0a71ce4](https://codeberg.org/tjdavid/coralite/commit/0a71ce4cdc44a7b0d4d0230700378e7c862bb663))
- add renderContext parameter to evaluation context ([216d342](https://codeberg.org/tjdavid/coralite/commit/216d3427a4a8f3b9cab3f4dae23b0c81caffc4e0))
- implement scoped style support for components ([0589108](https://codeberg.org/tjdavid/coralite/commit/0589108027a02f28e00e053bb908607bd258e282))
- add options parameter to transform method for serialization control ([11fab18](https://codeberg.org/tjdavid/coralite/commit/11fab182866458cdbbf118192b2848a13e253695))
- expose transform method to context source for plugin rendering ([bb6d4eb](https://codeberg.org/tjdavid/coralite/commit/bb6d4eb7302dae790a773490903829a6748976d9))
- add cloneDocumentInstance utility for safe document mutation ([b414461](https://codeberg.org/tjdavid/coralite/commit/b414461586f06d06bfde3144bb39999e1aa75afe))
- add concurrent rendering support with build-scoped render queues ([2658f96](https://codeberg.org/tjdavid/coralite/commit/2658f9607b3f757c12ce278668b74b255f68bfb3))
- add publishConfig to package.json files for public access and provenance ([a634901](https://codeberg.org/tjdavid/coralite/commit/a634901d5c79c6230b3e13c8c21c0fec3c54e1d2))
- switch test browser from Firefox to Chromium (playwright) ([093ba6b](https://codeberg.org/tjdavid/coralite/commit/093ba6b7b7e22d032d9a435aa92b71354a82b7e4))
- add server extension hook to plugin configuration (plugin) ([78ada4a](https://codeberg.org/tjdavid/coralite/commit/78ada4a0c4562575eb5ed5996d8e7ee996cecf38))
- add DOM creation benchmark showing 22x speedup (benchmarks) ([29bb1c5](https://codeberg.org/tjdavid/coralite/commit/29bb1c58203f9a97e5d8327c53b65f9bc7922fff))
- add async performance test (benchmarks) ([4f25b63](https://codeberg.org/tjdavid/coralite/commit/4f25b634a114f94a107ef72ec6ed46db5f76cc9c))

### 🐛 Bug Fixes

- remove unnecessary context binding in plugin evaluation ([4a39fc4](https://codeberg.org/tjdavid/coralite/commit/4a39fc4baa4110005ee2da93468ee2363c72648e))
- expose pages collection to plugins during initialization ([a396920](https://codeberg.org/tjdavid/coralite/commit/a396920dc3b572516ed5e0c7bf63b2cfe5d0b19b))
- use Object.entries instead of Object.values in cleanKeys ([6290c33](https://codeberg.org/tjdavid/coralite/commit/6290c33ab85889ddc0343f472b0ee48c9682ca39))
- rename local constructors to avoid shadowing imported types ([62fc468](https://codeberg.org/tjdavid/coralite/commit/62fc4683aee896654450590ccf272cb40768d879))
- return build results unconditionally ([7c3df81](https://codeberg.org/tjdavid/coralite/commit/7c3df81b043252ffd0e637e3701cb2b4cbcabca0))

### ⚡ Performance Improvements

- optimize findAttributesToIgnore with Map lookup ([22c1fcf](https://codeberg.org/tjdavid/coralite/commit/22c1fcf897206c4abc8ef2b839fcdc5783b76b82))
- replace Object.defineProperties per node with shared prototypes (dom) ([cf243d7](https://codeberg.org/tjdavid/coralite/commit/cf243d75498f77fcf0b6decb582ead0535474ac1))
- optimize compileAllInstances string building (script-manager) ([6286295](https://codeberg.org/tjdavid/coralite/commit/6286295d010c63080752ebaf71936790d2cf720c))

### ♻️ Code Refactoring

- unify component style system and add automatic CSS transformation ([760cf8e](https://codeberg.org/tjdavid/coralite/commit/760cf8e1883f9d67210aee3e40eb80a1e599d9dc))
- rename locals parameter to values in _generatePages ([347037e](https://codeberg.org/tjdavid/coralite/commit/347037ee65871e13b7ed9695270afd78d706709e))
- optimize context handling and plugin binding ([051b201](https://codeberg.org/tjdavid/coralite/commit/051b201557216c666ef4708560c2a3356ed50710))
- update JSDoc types to use Record type ([7c36e07](https://codeberg.org/tjdavid/coralite/commit/7c36e0731b426984f4a510e1a87a95edf33cf7ec))
- optimize cleanKeys function for single-pass efficiency ([032208f](https://codeberg.org/tjdavid/coralite/commit/032208f11b4cf6077b18b2cacb8ccd600b7a67b2))
- hoist kebab-to-camel regex to module scope ([69ed091](https://codeberg.org/tjdavid/coralite/commit/69ed091c635aefb61a406e01ee3b351e960c2a56))

### ✅ Tests

- remove e2e tests for styles since unit covers it ([b54cdb8](https://codeberg.org/tjdavid/coralite/commit/b54cdb8575252888a62036555406f6796c3e5145))

### 🔨 Other Changes

- release(coralite): version 0.21.0 ([949d15f](https://codeberg.org/tjdavid/coralite/commit/949d15fed04e01c06dd89d37aa8953f63c5e899d))

