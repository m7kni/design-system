# Changelog

## [3.2.4](https://github.com/m7kni/design-system/compare/ui-v3.2.3...ui-v3.2.4) (2026-12-29)


### Bug Fixes

* preserve overlay and meter edges and link tooltip descriptions ([#81](https://github.com/m7kni/design-system/issues/81)) ([cf9ce24](https://github.com/m7kni/design-system/commit/cf9ce24eaf7f216b0144861bf6535747ec72fe16))

## [3.2.3](https://github.com/m7kni/design-system/compare/ui-v3.2.2...ui-v3.2.3) (2026-12-27)


### Bug Fixes

* **ui:** render visible forced-colors pressed border on CauseStat ([#56](https://github.com/m7kni/design-system/issues/56)) ([125865f](https://github.com/m7kni/design-system/commit/125865fc11ea7d56723ee2a12b36e14d8fb6d695))


### Performance Improvements

* **site:** preload Space Grotesk and add metric-matched fallback to eliminate token-page CLS ([#61](https://github.com/m7kni/design-system/issues/61)) ([5fb21f2](https://github.com/m7kni/design-system/commit/5fb21f2eb3ef9c797340fc6a20a7824b04f72cf3))

## [3.2.2](https://github.com/m7kni/design-system/compare/ui-v3.2.1...ui-v3.2.2) (2026-12-26)


### Bug Fixes

* **ui:** add forced-colors focus outlines/state borders and visible FactStrip copy feedback ([#41](https://github.com/m7kni/design-system/issues/41)) ([45ca663](https://github.com/m7kni/design-system/commit/45ca6638c456d080b647d101aaa3c0427d3c7982))

## [3.2.1](https://github.com/m7kni/design-system/compare/ui-v3.2.0...ui-v3.2.1) (2026-12-26)


### Bug Fixes

* keep component text and control boundaries visible in both themes ([#31](https://github.com/m7kni/design-system/issues/31)) ([cd86493](https://github.com/m7kni/design-system/commit/cd864930bd316eaeec81a136272fea93f09b437d))

## [3.2.0](https://github.com/m7kni/design-system/compare/ui-v3.1.1...ui-v3.2.0) (2026-12-25)


### Features

* **site:** add install commands, dependencies and previews for catalogue items ([#29](https://github.com/m7kni/design-system/issues/29)) ([40c796a](https://github.com/m7kni/design-system/commit/40c796ae1ac6cb99948ae44a4af406b72a94f03a))
* **site:** generate readable HTML installation and pattern guide pages with link verification ([#23](https://github.com/m7kni/design-system/issues/23)) ([1c197bc](https://github.com/m7kni/design-system/commit/1c197bcac402af3930d67ac42cc87faa72b6ce32))
* **site:** generate visual semantic token reference page ([#27](https://github.com/m7kni/design-system/issues/27)) ([300c3cf](https://github.com/m7kni/design-system/commit/300c3cf219d0b8181f8bdfed2fd3b2a85d5e5d37))


### Bug Fixes

* **site:** add non-colour pressed filter cue, align mobile header focus order, and name filter group ([#20](https://github.com/m7kni/design-system/issues/20)) ([dcd9e9d](https://github.com/m7kni/design-system/commit/dcd9e9dbdd036d2e32adfa011a7d3628396f59a7))
* **ui:** add meter ARIA semantics, non-colour failure cue, and 3:1 track edge ring ([#25](https://github.com/m7kni/design-system/issues/25)) ([401c932](https://github.com/m7kni/design-system/commit/401c9324e5c1638f443ef01c3c2b7da63d2b806b))
* **ui:** announce FactStrip and ListPage status and keep forced-colours focus ([#26](https://github.com/m7kni/design-system/issues/26)) ([0edffb2](https://github.com/m7kni/design-system/commit/0edffb277a095ecfb6a09931478862e16c936763))
* **ui:** coalesce Table scroll and mutation measurements per animation frame ([#21](https://github.com/m7kni/design-system/issues/21)) ([f3bfffa](https://github.com/m7kni/design-system/commit/f3bfffabd5cfe9fa59a532a733c41f74ecd2edd2))
* **ui:** memoize ListPage filtering and rows and keep table mounted ([#28](https://github.com/m7kni/design-system/issues/28)) ([0de7bbd](https://github.com/m7kni/design-system/commit/0de7bbd1518db7db2e30dba6c31d4acf55f30b20))

## 3.1.1 (2026-12-24)


### Bug Fixes

* add the MIT licence file and name the copyright holder

## 3.1.0 (2026-12-24)


### Features

* **ui:** add AppShell and catalogue skip links and wrap shell content in main


### Bug Fixes

* **ui:** restore solid keyboard focus outline on Button

## 3.0.3 (2026-12-21)


### Bug Fixes

* **tokens:** distinguish overlay boundaries and destructive actions
* **tokens:** scope text and controls to navigation surfaces
* **ui:** keep workspace buttons legible in navigation fields

## 3.0.2 (2026-12-20)


### Bug Fixes

* **ui:** show table scroll edges and wrap prose cells

## 3.0.1 (2026-12-14)


### Bug Fixes

* **ui:** fill the last row of wrapped stat and fact strips

## 3.0.0 (2026-12-13)


### ⚠ BREAKING CHANGES

* **ui:** upgrade both packages together. Compare state keys and use the new header pair.

### Features

* **ui:** bring Orbit to shared components and the registry , closes

## 0.8.0 (2026-11-29)


### Features

* **ui:** add cause cells, failed facts, quiet rows and a plan column


### Bug Fixes

* **ui:** draw table, dialog and sheet rules in the hairline colour

## 0.7.0 (2026-10-31)


### Features

* **ui:** key Tabs and Separator on data-orientation and add NativeSelect

## 0.6.1 (2026-10-30)


### Bug Fixes

* **ui:** raise the inactive Tabs trigger to the muted ink token so it meets AA contrast

## 0.6.0 (2026-10-29)


### Features

* **ui:** make overflowing Table keyboard reachable and align Button, Dialog and Sheet with the console contract


### Bug Fixes

* **ui:** declare a top-level types entry
* **ui:** nest the menu label in a group in DropdownMenu stories
* **ui:** resolve radius and hover colours against defined tokens

## 0.5.0 (2026-09-19)


### Features

* **ui:** add journal console components

## 0.4.0 (2026-09-18)


### Features

* **ui:** give AppShell composable search, sidebar-footer and subheader slots


### Bug Fixes

* **tokens:** darken light-theme ok and warn so status words pass AA on hovered and selected rows

## 0.3.0 (2026-09-03)


### Features

* **ui:** add RUNNING, QUEUED, RETIRED and INFO to the status vocabulary

## 0.2.0 (2026-08-30)


### Features

* **ui:** app-shell and list-page blocks, toast, alert; type scale bridged into Tailwind

## 0.1.1 (2026-08-30)


### Features

* **ui:** app-shell and list-page blocks, toast, alert; type scale bridged into Tailwind


### Bug Fixes

* restore the npm publishing metadata that a broken command chain dropped


### Miscellaneous Chores

* **tokens:** kick off the first npm release

## 0.1.1 (2026-08-30)


### Features

* **ui:** app-shell and list-page blocks, toast, alert; type scale bridged into Tailwind


### Bug Fixes

* restore the npm publishing metadata that a broken command chain dropped


### Miscellaneous Chores

* **tokens:** kick off the first npm release

## 0.1.1 (2026-08-30)


### Bug Fixes

* restore the npm publishing metadata that a broken command chain dropped


### Miscellaneous Chores

* **tokens:** kick off the first npm release

## 0.1.1 (2026-08-30)


### Bug Fixes

* **ui:** rewrite only module specifiers in package build; gate pkg-build in check
