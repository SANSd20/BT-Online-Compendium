# CL0-E3 — Player-Facing Clan Selectors

CL0-E3 adds the bounded Clan identity selector surface for isolated verification. The existing birth-affiliation catalog continues to exclude Clan. The selector is mounted in the Stage 0 wizard only when the development server receives `?clanSelectors=isolated`; production builds cannot activate this boundary because it is guarded by `import.meta.env.DEV`.

## Workflow

The selector order is parent affiliation, individual Clan, primary caste, conditional Warrior sub-caste, and Phenotype. Parent changes clear the individual Clan; non-Warrior caste changes clear Warrior identity; Elemental Warrior choices establish the compatible Elemental Phenotype. Selection state is controlled draft state and never mutates or commits a character.

Canonical identities are consumed from `clanIdentity.ts`. Invading coverage is Diamond Shark, Ghost Bear, Hell's Horses, Jade Falcon, Nova Cat, Snow Raven, and Wolf. Homeworld coverage is Blood Spirit, Cloud Cobra, Coyote, Fire Mandrill, Goliath Scorpion, Ice Hellion, Star Adder, and Steel Viper. Primary castes are Warrior, Scientist, Merchant, Technician, and Laborer.

The selector presents all seven established Warrior labels: MechWarrior, Elemental, Elemental-Advanced, Aerospace Warrior, ProtoMech Warrior, Aerospace-Naval, and Warrior Other. The accepted CL0-E2 evaluator is consumed for the modeled request identities and preserves the ProtoMech gate. It also preserves the independent ordinary Aerospace pathway and does not invent package choices, historical dates, or downstream training rules.

## Boundaries and remaining integration

The selector is rendered inside the existing Stage 0 affiliation panel and uses controlled React draft state owned by `LifeModulesScreen`. It does not write to the character, preview, persistence, or ordinary affiliation state. When a Clan parent is selected, the existing Stage 0 Continue control is disabled and its handler rejects any ordinary-affiliation fallthrough. With no Clan draft selected, ordinary affiliations, ComStar, Word of Blake, and existing Order behavior remain on their established path.

CL0-D-EX01 remains unchanged: ProtoMech is recognized but unavailable because Aerospace Glass Jaw conflicts with the Trueborn Sibko prohibition. Selector edits do not change effect, Trait, Attribute, package, language, preview, persistence, or committed-character state. Homeworld service-era requirements remain a downstream chronology dependency.

E4 must supply the selected draft values to `ClanStage0Request` together with parent/individual Clan package choices, caste choices, Attribute/Trait/Skill choices, and language selection before `previewClanStage0` is invoked. E5 must add navigation and persistence of the bounded selection state and atomic continuation. The Stage 0 continuation point remains the existing affiliation continuation handler; no Clan fallthrough to ordinary affiliation is enabled.

## Verification — CL0-E3-R2

Windows Local Work reproduced the outstanding Independent browser failure on both the ACC candidate and a clean archive of `a371633864579be726ca5b459e44e72e5b40bdaa`. The exact test is “exercises all eight contexts, atomic commitment, save feedback, and responsive layouts” in `scripts/independent.integration.test.ts`. At line 93, `expect(consoleErrors).toEqual([])` received “Failed to load resource: the server responded with a status of 404 (Not Found)”. Chrome's network and console events identified `GET http://127.0.0.1:8021/favicon.ico` on the candidate and `GET http://127.0.0.1:1144/favicon.ico` on the baseline. Vite returned HTTP 404 for the candidate request. The baseline reproduced the same status, resource path, and assertion. The HTML declares no favicon and the application provides no root favicon. The Independent test, HTML, public files, and Vite configuration have no CL0-E3 changes.

This is an existing development-server resource failure in the Local Work browser run. The full integration command finished with 26 of 27 tests passing and the Independent test as the sole failure. Final regression acceptance remains open. Proposed disposition is a separately scoped favicon correction followed by focused and full browser reruns with the same assertions.

| Check | Result |
| --- | --- |
| `npm run check` | Passed lint, 121 unit test files and 759 tests, and production build. |
| Focused selector and wizard unit tests | 25 of 25 passed. |
| Isolated Clan browser suite | 2 of 2 passed. Its normal-route case uses Vite development mode. |
| Separate `npm run build` | Passed. |
| Actual production artifact | Served locally at the GitHub Pages base. Opened `/BT-Online-Compendium/?clanSelectors=isolated#/life-modules` and advanced to Stage 0. The Clan panel and both Clan parent options were absent. The configured Independent flow still enabled Continue. |
| `git diff --check` | Passed. |

### Selector coverage

- Browser inspection confirmed both parent affiliations, all seven Invading and eight Homeworld identities under their respective parents, all five primary castes, all seven Warrior identities, and all four Phenotype display options.
- Browser interaction confirmed eligible ordinary Aerospace feedback and the CL0-D-EX01 mechanically unsupported feedback for ProtoMech. Eligibility feedback is bounded to modeled requests. The seven displayed Warrior identities and four displayed Phenotypes do not imply equivalent transaction support for every combination.
- Changing from Homeworld to Invading cleared the Clan identity. Changing away from Warrior cleared its identity, and Elemental selected the compatible Phenotype. Tab moved through the enabled controls in selector order. No document-level horizontal overflow was observed at 1440, 768, 600, 390, or 360 CSS pixels. The check covered tab order and focus movement.
- The browser probe prepared a valid ordinary Independent selection and verified that selecting a Clan parent disabled Continue. Clan edits left browser storage unchanged and did not advance to Stage 1. Source review confirmed the continuation handler returns before ordinary affiliation application when a Clan draft is active.
- The Homeworld service-era, Field Aptitude, Clan Fields, and later training dependencies remain deferred under CL0-E2. The selector introduces no historical eligibility decision. E4 still owns required choices, request assembly and preview/Continue integration. E5 still owns bounded draft persistence and navigation.

## Final verification - CL0-E3-R3

The R2 investigation above records the original failure on both the pinned ACC baseline and the CL0-E3 candidate. R3 separately authorized correction of that baseline resource defect. The public directory contained only a character construction illustration and no standalone application icon. The existing header uses an amber boxed `BT` mark in `src/ui/App.tsx` and `src/styles.css`. The correction reproduces that mark as `public/favicon.svg`, using the existing amber and dark background colors, and adds one declaration to `index.html`:

```html
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
```

The existing Vite configuration resolves the icon at `/favicon.svg` in development and emits `/BT-Online-Compendium/favicon.svg` in the built HTML. The GitHub Pages workflow continues to publish `dist`. Neither Vite nor the Pages workflow needed changes.

The exact Independent test passed with its original `expect(consoleErrors).toEqual([])` assertion. Chrome's development-server network trace showed `GET /favicon.svg` returning HTTP 200 with `image/svg+xml` and no favicon console failure. A local preview of the actual production build under `/BT-Online-Compendium/` confirmed HTTP 200 and no favicon console error both with and without `?clanSelectors=isolated`. In both cases, the Clan panel and Clan birth-affiliation options were absent. Independent remained selectable and could enable Continue. ComStar and Word of Blake each opened their affiliation layer.

### Rendered selector coverage

The development-only Stage 0 browser probe compared all displayed options with the expected labels for both parents, seven Invading identities, eight Homeworld identities, five primary castes, seven Warrior identities, and four Phenotypes. It exercised the parent-to-Clan reset, Warrior-to-Scientist visibility and reset, and Elemental Phenotype selection. Independent Aerospace eligibility and the CL0-D-EX01 ProtoMech explanation both passed. It confirmed disabled prerequisites, disabled Continue with a Clan draft even after an ordinary affiliation was ready, unchanged browser storage, and no Stage 1 progression. The unchanged continuation handler retains the ordinary-affiliation fallthrough guard.

Rendered Chrome captures at 1440, 768, 600, 390, and 360 CSS pixels showed a visible amber Phenotype focus outline after keyboard navigation, readable labels and eligibility text, and no unintended clipping of the inspected controls or focus outline. Computed focus styling showed a 3px amber outline with a 3px offset, and the document had no horizontal overflow at all five widths. Tab order followed Parent affiliation, Individual Clan, Primary caste, Warrior sub-caste, and Phenotype in the Warrior flow. Initial and Scientist-state captures confirmed disabled dependent controls and conditional visibility.

### Final results and continuation

| Verification | Final result |
| --- | --- |
| Exact Independent browser test | 1 of 1 passed with original assertions. |
| Focused Clan selector and wizard tests | 25 of 25 passed. |
| Isolated Clan browser tests | 2 of 2 passed. |
| Exact `npm run check` | Passed lint, 121 unit test files and 759 tests, and production build. |
| Separate `npm run build` | Passed. |
| Full `npm run test:integration` | 27 of 27 passed across four files. |
| `git diff --check` | Passed. |

The initial full run, while other verification processes were active, passed Independent and timed out waiting for the Start Life Modules link in the source-valid Capellan progression test. The unchanged full command, run on its own, passed all 27 tests. The timeout did not reproduce and its cause was not established. The test inventory is unchanged. The final regression run resolves the acceptance blocker recorded in R2. CL0-E3 and its wizard integration are ready for checkpoint persistence. Verification covered every displayed option and representative behavior. Exhaustive combinations, comprehensive CL0-E6 accessibility acceptance, and live deployment verification remain outside this checkpoint.

E4 must assemble `ClanStage0Request` from the draft identity selections and required parent/Clan package, caste, Attribute, Trait, Skill, and language choices, then integrate preview and guarded Continue. CL0-D-EX01 remains gated and Homeworld chronology remains deferred under CL0-E2. E5 continues to own draft persistence and navigation. Public Clan creation remains disabled.
