# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [0.6.2](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.6.1...v0.6.2) (2027-01-01)


### Features

* **tokens:** share Operation Santa map, print, site and macOS roles ([#31](https://github.com/hopetambala/style-dictionary-dlite/issues/31)) ([3a7e8ff](https://github.com/hopetambala/style-dictionary-dlite/commit/3a7e8ffd9185db3e086de530b673899e5e099ce4))

## [0.6.1](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.6.0...v0.6.1) (2027-01-01)


### Features

* **tokens:** match Puente to its Roboto and butter yellow brand ([#28](https://github.com/hopetambala/style-dictionary-dlite/issues/28)) ([d2baa6e](https://github.com/hopetambala/style-dictionary-dlite/commit/d2baa6e8f7019f21beb9cee5fefc764941245336))

## [0.6.0](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.7...v0.6.0) (2027-01-01)


### Features

* **mcp:** add the interactive dLite token explorer ([#27](https://github.com/hopetambala/style-dictionary-dlite/issues/27)) ([ecc5399](https://github.com/hopetambala/style-dictionary-dlite/commit/ecc5399e070de9399a6a229a8b8a7b1b5a14d8a3))

## [0.5.7](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.6...v0.5.7) (2027-01-01)


### Bug Fixes

* **tokens:** keep Sneaks red and meet AA across all bundled themes ([33032d5](https://github.com/hopetambala/style-dictionary-dlite/commit/33032d5cc561285fa3fa43e817549deb83d020a8))

## [0.5.6](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.5...v0.5.6) (2027-01-01)


### Bug Fixes

* **tokens:** meet contrast thresholds for Kooky and all Survivor themes ([7122d6e](https://github.com/hopetambala/style-dictionary-dlite/commit/7122d6e52e1da18012d7144159d74c442713bbbd))

## [0.5.5](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.4...v0.5.5) (2027-01-01)


### Features

* **mcp:** expose dLite tokens and project tools to MCP clients ([#23](https://github.com/hopetambala/style-dictionary-dlite/issues/23)) ([0e55a57](https://github.com/hopetambala/style-dictionary-dlite/commit/0e55a5721d022a0721a7d0d3de12055db3fe8c33))

## [0.5.4](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.3...v0.5.4) (2026-12-31)


### Features

* **cli:** add scaffolding and CI checks in npm workspaces ([#19](https://github.com/hopetambala/style-dictionary-dlite/issues/19)) ([ae29af5](https://github.com/hopetambala/style-dictionary-dlite/commit/ae29af5578a2e5130ae69c301749b97558353b71))

## [0.5.3](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.2...v0.5.3) (2026-12-25)


### Bug Fixes

* restore web/manifest.json in the npm package ([#17](https://github.com/hopetambala/style-dictionary-dlite/issues/17)) ([46fe1d0](https://github.com/hopetambala/style-dictionary-dlite/commit/46fe1d000b49c530004da13f3f4ff9fd7cd2074f))

## [0.5.2](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.1...v0.5.2) (2026-12-11)


### Bug Fixes

* use 4px medium corners in the Altadena Bagel Co. brand ([#16](https://github.com/hopetambala/style-dictionary-dlite/issues/16)) ([7cfe199](https://github.com/hopetambala/style-dictionary-dlite/commit/7cfe19980441a96f6c09a0b3f33fd5b126faa97b))

## [0.5.1](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.5.0...v0.5.1) (2026-12-11)


### Features

* add the Altadena Bagel Co. brand ([#15](https://github.com/hopetambala/style-dictionary-dlite/issues/15)) ([b3d1f78](https://github.com/hopetambala/style-dictionary-dlite/commit/b3d1f7887cd75ee2f17208e52ed6a04c81a9d52f)), closes [#23508](https://github.com/hopetambala/style-dictionary-dlite/issues/23508)

## [0.5.0](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.4.0...v0.5.0) (2026-12-10)


### Features

* build outside brands from the npm package (dlite-tokens CLI, buildBrand API) ([#14](https://github.com/hopetambala/style-dictionary-dlite/issues/14)) ([7167233](https://github.com/hopetambala/style-dictionary-dlite/commit/716723311b503bea53f26110ee4710648f3b2cea))

## [0.4.0](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.10...v0.4.0) (2026-11-12)


### ⚠ BREAKING CHANGES

* Puente's action-primary, action-primary-active,
text-tertiary and dark text-on-primary values change. Consumers pinned
to ^0.3 keep the old colours until they opt in to 0.4.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* ci: upgrade npm before the lockfile-less install

npm 10.9.9 (Node 22's default on the runner) crashes resolving this
dependency tree without a lockfile: "Cannot read properties of null
(reading 'edgesOut')". npm 11 resolves it. publish.yml already upgrades
npm first, so CI now runs the same install that publishing does.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* fix: close Puente's remaining contrast gaps

- text-secondary (light): neutral-600 -> neutral-700. It had become the
  same grey as text-tertiary, so the text hierarchy collapsed.
- muted (light): neutral-500 -> neutral-600 (2.30 -> 4.76:1); now gated.
- Puente feedback-danger (dark): red-500 -> red-400 (4.46 -> 7.01:1 on
  surface-raised/sunken).
- Puente feedback-warning-fg (light): yellow-800 -> yellow-900
  (4.36 -> 8.25:1 on feedback-warning-bg).

The last two are Puente brand overrides because Sneaks and Survivor
inherit the semantic feedback-danger and every other brand inherits
feedback-warning-fg. Other brands' outputs are unchanged.

The contrast gate drops its known-gap exceptions and checks that
text-secondary and text-tertiary stay distinct.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

### Features

* accessible contrast, focus, target and breakpoint tokens ([#13](https://github.com/hopetambala/style-dictionary-dlite/issues/13)) ([ce0720b](https://github.com/hopetambala/style-dictionary-dlite/commit/ce0720b4744816cf8d97f06d65dbcd50a6a604f5))

## [0.3.10](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.9...v0.3.10) (2026-07-06)


### Bug Fixes

* dark mode values too pale ([670b1b9](https://github.com/hopetambala/style-dictionary-dlite/commit/670b1b95774b6353a16a73f9869ee1cdec6406c4))

## [0.3.9](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.8...v0.3.9) (2026-07-05)


### Features

* dark mode redesign for sneaks brand ([94dc68b](https://github.com/hopetambala/style-dictionary-dlite/commit/94dc68b671f68c21df304fc0699aaa2a4291320b))

## [0.3.8](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.6...v0.3.8) (2026-07-03)


### Features

* fix a11y contrast ([c8658bd](https://github.com/hopetambala/style-dictionary-dlite/commit/c8658bd554007b5adfe0e4ade2a668c15fe9b1f2))

## [0.3.6](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.5...v0.3.6) (2026-07-01)

## [0.3.5](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.4...v0.3.5) (2026-07-01)


### Features

* add sneaks ([7210c53](https://github.com/hopetambala/style-dictionary-dlite/commit/7210c53b4492ae20c3b45fe103a1ee5880cbf84b))

## [0.3.4](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.3...v0.3.4) (2026-06-12)


### Features

* **tokens:** add surface-scrim alpha color token ([16e81ab](https://github.com/hopetambala/style-dictionary-dlite/commit/16e81aba06fdd9ecbf6840bcf82ef63656d084c3))

## [0.3.3](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.2...v0.3.3) (2026-06-11)


### Features

* **tokens:** add typography letter-spacing, line-height, and size-350 semantic tokens ([b11de3f](https://github.com/hopetambala/style-dictionary-dlite/commit/b11de3fb996ed2abb9d7a0b2affbd586058b39c2))

## [0.3.2](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.1...v0.3.2) (2026-06-03)


### Features

* add different fonts for each brand ([26436b6](https://github.com/hopetambala/style-dictionary-dlite/commit/26436b62eea326017a89413536ebcf8bfb8ef984))

## [0.3.1](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.3.0...v0.3.1) (2026-05-31)

## [0.3.0](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.8...v0.3.0) (2026-05-31)


### ⚠ BREAKING CHANGES

* add motion tokens

### Features

* add feedback/z-index/sizing/effect tokens + utilities ([c6a1d63](https://github.com/hopetambala/style-dictionary-dlite/commit/c6a1d63f4e686c57774a9ebbb3badaa88bc3ecbb))
* add motion tokens ([caa45c8](https://github.com/hopetambala/style-dictionary-dlite/commit/caa45c8b2d27ac76588745346e1c83cb0e28b142))


### Bug Fixes

* add on dark tokens ([14592bf](https://github.com/hopetambala/style-dictionary-dlite/commit/14592bfce4a8386a86101470858c07d1b57d4337))

## [0.2.8](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.7...v0.2.8) (2026-04-02)


### Features

* add playful saturated colors to ramp ([1d2d0d0](https://github.com/hopetambala/style-dictionary-dlite/commit/1d2d0d011e068aa4741cd15c5b4b256c0958f570))

## [0.2.7](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.6...v0.2.7) (2026-03-17)


### Bug Fixes

* fix a11y contrast issue for brand colors ([d910b3f](https://github.com/hopetambala/style-dictionary-dlite/commit/d910b3f3ce2989a4c898ef461124602403c5de21))

## [0.2.6](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.5...v0.2.6) (2026-03-17)


### Features

* add puente's true brand ([db79ccb](https://github.com/hopetambala/style-dictionary-dlite/commit/db79ccbb7525cd079893b70364b01be47d135100))

## [0.2.5](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.4...v0.2.5) (2026-03-16)

## [0.2.4](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.3...v0.2.4) (2026-03-16)

## [0.2.3](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.2...v0.2.3) (2026-03-16)

## [0.2.2](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.1...v0.2.2) (2026-03-16)

## [0.2.1](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.2.0...v0.2.1) (2026-03-15)


### Features

* add new types ([5bafd3f](https://github.com/hopetambala/style-dictionary-dlite/commit/5bafd3f980015faa7e5c2adc14dc836ed429742f))

## [0.2.0](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.1.0...v0.2.0) (2026-03-15)


### ⚠ BREAKING CHANGES

* update all names to use design system's prefix

### Features

* add utility classes ([483d7e8](https://github.com/hopetambala/style-dictionary-dlite/commit/483d7e814a909f01e81aaa732bccfc255ce904e5))


### Bug Fixes

* stablize our spacing and color ramps across all brands ([23dd0b2](https://github.com/hopetambala/style-dictionary-dlite/commit/23dd0b29d6fe201354f46f02794e323bfcb5b15f))
* update all names to use design system's prefix ([b759fcd](https://github.com/hopetambala/style-dictionary-dlite/commit/b759fcd4aeebe684221f8fd0aa3bd85f14c0d0f4))

## [0.1.0](https://github.com/hopetambala/style-dictionary-dlite/compare/v0.0.7...v0.1.0) (2026-03-14)


### ⚠ BREAKING CHANGES

* create react native output for dlite

### Features

* create react native output for dlite ([7a1764c](https://github.com/hopetambala/style-dictionary-dlite/commit/7a1764c57c94d8a484cc1a403e34b6b9cff6437f))

## 0.0.7 (2026-03-14)


### Bug Fixes

* add repository url for npm provenance verification ([6c63cf9](https://github.com/hopetambala/style-dictionary-dlite/commit/6c63cf9b2ab4e00fa353409c892ba4a9ffde96c1))
* only tag after successful npm publish ([524a545](https://github.com/hopetambala/style-dictionary-dlite/commit/524a54569f7448c65c33d9c086c58106fe7cb9d0))
* restore trusted publishing and clean stale tags ([b51a696](https://github.com/hopetambala/style-dictionary-dlite/commit/b51a696e5225e2f6d0afb28ccfebcb0277ee1795))
* use NPM_TOKEN from release environment for publishing ([bf81030](https://github.com/hopetambala/style-dictionary-dlite/commit/bf81030d68c2ab71b260debefa238dc08fe6ad73))
* use trusted publishing without registry-url override ([46e170d](https://github.com/hopetambala/style-dictionary-dlite/commit/46e170d5a077d6ce4b8b6947f6dff3078b6b306e))

## 0.0.6 (2026-03-14)


### Bug Fixes

* add repository url for npm provenance verification ([6c63cf9](https://github.com/hopetambala/style-dictionary-dlite/commit/6c63cf9))
* use NPM_TOKEN from release environment for publishing ([bf81030](https://github.com/hopetambala/style-dictionary-dlite/commit/bf81030d68c2ab71b260debefa238dc08fe6ad73))
