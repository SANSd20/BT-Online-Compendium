# CL0-E4 - Required Choices, Languages, Preview and Continue

## Starting checkpoint and CL0-E3 closure

| Evidence | Result |
| --- | --- |
| ACC | SANSd20/BT-Online-Compendium main at `f8276c79d23c443d9c7e09701c7568dee67a136e`, tree `86edc0a37b752af855f0ebbe7d350fac7e7a0078`, Public Alpha `0.1.0-alpha.165-b22`. Local and remote main agreed. |
| ARD | SANSd20/AToW-Reference-Data main at `24e77517bc23725832caf692f075367f5d101898`. Clean locally and matched remote main. |
| CL0-E3 implementation verification | Accepted evidence includes 759/759 unit, 25/25 focused selector/UI, 2/2 isolated Clan browser, 27/27 full browser regression, exact check, and separate production build. |
| Deployment | GitHub Actions run [48207220312](https://github.com/SANSd20/BT-Online-Compendium/actions/runs/48207220312) succeeded for the authorized commit, including build and Pages deployment. |
| Automated live verification | Windows Local Work Chrome failed with `net::ERR_NAME_NOT_RESOLVED` before receiving a response. |
| Manual live verification | The user confirmed live availability, the favicon, and all six remaining live behavioral checks in ATOW Dev 3. |
| Formal acceptance | ATOW Dev 3 accepted and closed CL0-E3. |

## Source and contract reconciliation

The source hierarchy is the Corrected Third Printing, applicable Errata v4.0, canonical ARD records, and the accepted CL0-A through CL0-E3 contracts. The source audits for printed pages 69–71 establish package ownership. E1 owns the transaction entry points, E2 owns Stage 0 eligibility and support boundaries, and E3 owns the isolated selector state.

| Owner | Choice inventory and limits found during inspection |
| --- | --- |
| Invading parent, p. 69 | English primary and 75 XP. The parent source row and local source extract list no secondary language. The handoff calls for a permitted secondary language, so the governing source or interpretation needs reconciliation. Parent awards are fixed. |
| Individual Invading Clans, p. 69 | Diamond Shark has an audit/source mismatch for the +10 XP Skill (Technician/Any in the audit, Perception in the source extract). Ghost Bear has Art/Any. Wolf chooses two Skills from Interest/Any, Leadership, Negotiation, Perception, and Strategy. Hell's Horses, Jade Falcon, Nova Cat, and Snow Raven use fixed awards in the audited rows, including Nova Cat's Language/Japanese Skill award. |
| Homeworld parent, p. 70 | English primary, no default secondary language, 50 XP, and fixed parent awards. |
| Blood Spirit and Ice Hellion, p. 70 | Fixed package destinations. |
| Cloud Cobra, p. 70 | Theology subject and another Skill. |
| Coyote, p. 70 | One package-listed Trait and a Survival subject. |
| Fire Mandrill, p. 70 | Two distinct Attributes (+75 XP and -20 XP), one listed Trait, two distinct listed Skills, and the Language/Secondary +20 XP destination. The accepted language list is Chinese, French, German, Japanese, Russian, and Spanish. |
| Goliath Scorpion, p. 70 | One listed Trait, including the parameterized Exceptional Attribute/INT option. Russian or Warrior-only Goliath Scorpion Battle Language is a metadata selection. The existing contract grants no Language Skill XP for that selection. |
| Star Adder and Steel Viper, p. 70 | Star Adder chooses one listed Compulsion. Steel Viper supplies a Survival subject. |
| Castes and Warrior rows, p. 71 | Scientist supplies Interest and Science subjects; Technician supplies Interest and Technician subjects; Merchant supplies a Protocol subject; Laborer supplies Career and Interest subjects. The Warrior rows grant fixed awards. Warrior identity and Phenotype are separate selections. |
| Phenotype and later rules | Preserve canonical definitions and existing applicable effects. Field Aptitude, Clan Fields, later training, service-era chronology, and historical eligibility retain their downstream boundaries. |

## Implementation blockers

- The E1 builder records the Invading Clan identity but schedules no individual Invading Clan package. Wiring Continue to it as-is would allow the transaction to succeed without the individual package's awards and provenance.
- The engine has standalone operations for additional Warrior packages, but the E1 request and E2 eligibility types use the narrower three-identity boundary. The E1 router has explicit Aerospace and ProtoMech branches and routes the remaining accepted identity to Warrior Other. E1/E2 also omit the E3 Normal Human option from their Phenotype type. The request has no explicit birth-origin or parent-language fields. These are shared transaction and eligibility contract gaps.
- Homeworld execution resolves fixed awards with open destinations in addition to declared choices. E2's required-choice discovery does not include all of those destinations. The builder also forwards the shared choice map to both caste and Homeworld operations, and Homeworld history records every forwarded entry under its own package. A complete shared choice contract needs to account for discovery, validation, and correct provenance ownership before preview or Continue can treat the request as complete.

CL0-E4 implementation is blocked at source and shared contract reconciliation. Continue remains on the E3 disabled boundary. No E4 controls, preview, or commitment behavior were verified or introduced. CL0-D-EX01 remains gated, ordinary Aerospace retains its independent path, and public Clan creation remains disabled. The preflight and documentation review do not repeat the accepted CL0-E3 verification suites.

## Continuation boundary

Resolve the Invading secondary-language and Diamond Shark source discrepancies, then reconcile the accepted engine and eligibility contracts for individual awards, Warrior and Phenotype routing, parent-language and birth-origin inputs, and package-owned choices. Preview and Continue can then share one validated request and the existing atomic transaction path. E5 retains saved-draft persistence, restoration, navigation, and Final Review.

## R2A source corrections and language ownership

ATOW Dev 3 accepted the read-only CL0-E4-R1 investigation and authorized this bounded correction. The authoritative Corrected Third Printing PDF is ARD source `source.atow-corrected-third-printing` (SHA-256 `32D9B06655D1A0A108CD7F6B6ED9EFDA41A9673671E9ADEB285A02A5B769EF37`). The applicable 17 November 2024 Errata v4.0 is `source.atow-v4-errata` (SHA-256 `998141687F3F71F8347DA46FC4C2A87C9595CF37B75CAFDB0EEBB88301E453EF`). R1 visually checked printed pages 69–71 (PDF pages 71–73). No applicable erratum changes either correction.

- **E4-B01.** Both parents list English primary and no secondary language. The earlier CL0-D-R7 finding of an Invading Clan “Any secondary” is superseded. The existing context metadata was already correct. `applyUniversalStage0` now derives English for either Clan parent when no selection is supplied and rejects explicit alternatives before applying awards. The generic selector remains available for other affiliations.
- **E4-B02.** The Diamond Shark Skill line in both ACC audits now records Negotiation +20, Perception +10, and Protocol/Diamond Shark +10. All other awards and adjacent rows are intact. The individual Diamond Shark executor remains R2B.
- **Award ownership.** The existing Universal affiliation-language award still grants +20 XP with p. 62 provenance. For Clan parents it combines with the existing fixed English +20 into one 40 XP Skill entry before optimization. No parent secondary-language or extra Clan language award was added. Nova Cat’s fixed Japanese +5 remains an individual award pending R2B. Fire Mandrill retains its individual +20 secondary-language award. Goliath Scorpion retains Russian or Warrior-only Battle Language as package-owned metadata without Skill XP.
- **Fixture consequence.** Correcting the existing Clan fixtures from Mandarin Chinese to fixed English changed the downstream optimization of two separate 20 XP Skills into one 40 XP English Skill. The existing optimizer retains 36 XP and returns 4, a 36 XP reduction in the refund compared with the old fixture. The amended finalization fixture still verifies the exact 400 XP DEX/WIL spend and retains the readiness blocker. No optimization or later-stage code changed.

### Approved corrective decisions and sequence

1. Preserve existing internal identity-only records without automatic missing-award backfill. Identify incomplete records and prevent unsafe recommitment in the applicable corrective phase. Repair and migration policy remain deferred.
2. Consume validated existing birth origin or require a canonical selection where applicable. Do not infer origin from Clan, caste, Phenotype, or campaign year.
3. Keep unresolved combinations gated while proceeding with unaffected mechanics. These are unresolved cases rather than permanent exceptions.
4. ARD remains read-only. Existing verified canonical and legacy evidence may be used. New canonical package records require separate authorization.
5. Use shared package-owned choice descriptors and validated forwarding. Retain the flat request if practical. Reject stale, unknown, conflicting, and foreign inputs, and record only consumed choices.

The sequence is R2A source corrections and language ownership, R2B individual Invading Clan packages, R2C shared choice ownership and validation, R2D Warrior/Phenotype/birth-origin contracts, R2E unified transaction integration, and R2F integrated mechanical acceptance. E4 player-facing choices, languages, preview, and Continue remain paused until corrective acceptance. R2B must implement all seven individual p. 69 rows, their signed awards, required choices, package history and provenance, and duplicate prevention without backfilling existing records. The unified-route gap, shared-choice forwarding and validation gaps, and narrower Warrior/Phenotype contracts remain open. CL0-D-EX01, chronology deferral, and the public Clan-disabled boundary are unchanged.

### R2A verification

Focused verification passed **158 tests across 11 files**, covering both parent contexts, implicit and explicit English, rejection of Russian and other alternatives without mutation, no duplicate resolution, existing Homeworld language ownership, and ordinary and Order regressions. Exact `npm run check` passed lint, **762 tests across 121 files**, and its production build. A separate `npm run build` passed. Full `npm run test:integration` passed **27 tests across four files**. The actual built app at `/BT-Online-Compendium/` excluded Clan options and selectors with and without `?clanSelectors=isolated`; the favicon returned HTTP 200. `git diff --check` passed. The local production inspection did not involve a deployment.

## R2A formal closure

ATOW Dev 3 formally accepted and closed R2A at ACC commit `2f68c9dab8e156b70201d47c5f53ed7638921996`, tree `e6b9449693fb959bfbb078bc4b711036d7ca2b7f`. GitHub Actions run [48215007446](https://github.com/SANSd20/BT-Online-Compendium/actions/runs/48215007446) built and deployed successfully. Windows Local Work automated live verification remained DNS-blocked. The user manually confirmed all six live checks and approved formal closure. Those checks remain accepted.

## R2B standalone individual Invading Clan packages

The source is the Corrected Third Printing, printed p. 69 (PDF p. 71), checked in R1 and corrected in the R2A audits. The workspace PDF and 17 November 2024 v4.0 errata matched the source hashes recorded in R2A. No applicable erratum changes these rows. The signed awards below are individual package awards. The parent cost remains 75 XP, and individual packages have zero additional module cost.

| Clan | Attributes | Traits | Skills and choices |
| --- | --- | --- | --- |
| Diamond Shark | STR -45, INT +25, EDG -50 | Connections +25, Equipped +25, Wealth +30 | Negotiation +20, Perception +10, Protocol/Diamond Shark +10 |
| Ghost Bear | STR +25, BOD +25 | Compulsion/Hate Hell's Horses -25, Exceptional Attribute/STR +50, Slow Learner -50 | One concrete Art subject +10, Protocol/Ghost Bear +10, Streetwise/Rasalhague +5 |
| Hell's Horses | STR +25, BOD +25 | Compulsion/Hate Ghost Bears -25, Introvert -30 | Melee Weapons +10, Navigation/Ground +15, Protocol/Hell's Horses +15, Survival/Desert +15 |
| Jade Falcon | WIL +25 | Compulsion/Falcon Pride -75, Compulsion/Hate Steel Vipers -50, Reputation +100 | Acting +10, Martial Arts +15, Protocol/Jade Falcon +15, Survival/Forests +10 |
| Nova Cat | EDG +120 | Enemy/The Clans -100, Enemy/Draconis Combine -50, Equipped +50, Reputation -100, Sixth Sense +100 | Interest/Nova Cat Vision Quest +10, Language/Japanese +5, Protocol/Draconis Combine +5, Protocol/Nova Cat +10 |
| Snow Raven | INT +20 | Compulsion/Raven Pride -50, Connections +50 | Negotiation +10, Protocol/Snow Raven +10, Zero-G Operations +10 |
| Wolf, including Wolf-in-Exile | INT +25, WIL +25 | Compulsion/Wolf Pride -50, Equipped +50, Enemy -100, Reputation +70 | Protocol/Wolf +10. Choose two distinct listed options at +10 each from Interest/Any, Leadership, Negotiation, Perception, and Strategy. Resolve a concrete Interest subject if chosen. |

The internal `grant-invading-clan-package` operation requires the canonical Clan foundation and committed Invading parent. It resolves package-owned choices before applying awards. `ghost-bear.art` uses `Art/<subject>`; `wolf.skills.one` and `wolf.skills.two` use the printed list, with `Interest/<subject>` as a single option. Existing open-subject validation normalizes concrete Art and Interest text. Missing, foreign, excess, unresolved Any, and duplicate listed choices fail.

The standalone operation uses the existing atomic transaction and writes the individual identity after signed ledger awards and history are constructed. Invading history preserves the existing version-1 envelope, adds explicit Invading parent ownership, and contains printed-row provenance and only consumed choices. The existing internal JSON gate remains in place. Identity-only records remain readable internally with no migration or award backfill. The executor rejects pre-existing individual identities, history, or individual module markers. Existing Homeworld history validation remains on its established path. Nova Cat's Japanese +5 is an individual Skill award; the Universal grants still produce English 40 XP.

### Verification

The standalone package file passed **24/24** tests. Focused verification passed **119/119 across 16 files**, including identity, destinations, Homeworld, history, codec, parent-language, existing Clan transaction and eligibility, caste, Phenotype, and wizard checks. Exact `npm run check` passed lint, **786/786 unit tests across 122 files**, and production build. Separate `npm run build` passed. Full `npm run test:integration` passed **27/27 across four files**. The isolated Clan browser suite passed **2/2** and confirmed Continue remains disabled. In the built app at `/BT-Online-Compendium/`, both normal and query routes excluded Clan options and selectors, kept Independent and the ComStar/WoB lifecycle available, and served the favicon with HTTP 200. `git diff --check` passed. No deployment was performed.

### Remaining corrective phases

R2C owns shared choice discovery, validation, forwarding, and provenance ownership across packages. R2D owns expanded Warrior, Phenotype, and birth-origin eligibility, including unresolved combinations. R2E owns wiring these standalone operations into the unified Clan Stage 0 transaction. Existing Homeworld choices, Fire Mandrill language and Goliath Scorpion metadata, independent ordinary Aerospace, CL0-D-EX01, and deferred chronology remain outside these R2B changes. The unified Clan builder does not invoke the new operation. Clan Continue and public Clan creation remain disabled, and player-facing E4 remains paused.

### Next rollout queue

**UI-01 — Duplicate No Sub-affiliation. APPROVED — QUEUED FOR NEXT ROLLOUT.** Free Worlds League was observed to show both “No Sub-affiliation” and “No sub-affiliation”; Federated Suns showed one. The approved future correction is exactly one “No Sub-affiliation” option, with standardized capitalization, first in every applicable ordinary affiliation dropdown. Preserve actual sub-affiliation options and the full parent affiliation cost when no sub-affiliation is selected. Verify every ordinary affiliation dropdown. The cause remains unestablished. UI-01 was neither investigated nor implemented during R2B.

**UI-02 — Excessive Stage 0 vertical spacing. APPROVED — QUEUED FOR NEXT ROLLOUT.** Reduce the space between the ComStar/WoB controls and Affiliation Attributes while preserving consistent section spacing and alignment. Verify desktop and mobile widths and check for overlap when conditional Order controls are displayed. The layout cause remains unestablished.

## CL0-E4-R2C — Shared choice ownership and validation

R2B is formally closed at ACC commit `dc5c1ea2980968bb1ec8ab50a74fd931b90efa48`. Deployment workflow `48218356666` passed and the user confirmed all seven manual live checks. Windows Local Work could not resolve GitHub Pages for automated live verification. R2C started from that ACC commit and ARD commit `24e77517bc23725832caf692f075367f5d101898` with both local tracking refs matching. Local Git DNS failed. An independent GitHub lookup confirmed both remote main heads. The local Corrected Third Printing and v4.0 errata hashes matched the source authority.

| Owner | Required choices and award treatment |
| --- | --- |
| Ghost Bear | `ghost-bear.art`, concrete Art subject, +10 XP |
| Wolf | `wolf.skills.one`, `wolf.skills.two`, distinct listed Skills, +10 XP each. Interest requires a concrete subject. |
| Cloud Cobra | `cloud-cobra.theology`, concrete Theology Interest, +20 XP. `cloud-cobra.other-skill`, a different supported Skill destination, +10 XP. |
| Coyote | `coyote.trait`, one printed Trait, +10 XP. `coyote.survival`, concrete Survival subject, +10 XP. |
| Fire Mandrill | `fire-mandrill.attributes.positive` and `fire-mandrill.attributes.negative`, distinct Attributes, +75 and −20 XP. `fire-mandrill.trait`, one listed Trait, +150 XP. `fire-mandrill.skills.one` and `fire-mandrill.skills.two`, two distinct listed Skill families, +10 XP each. `fire-mandrill.secondary-language`, one of the six printed languages, +20 XP. |
| Goliath Scorpion | `goliath-scorpion.trait`, one listed Trait, +100 XP. `goliath-scorpion.language`, Russian or Warrior-only Battle Language, metadata only. |
| Star Adder | `star-adder.compulsion`, Adder Arrogance or Burrock Forever!, −60 XP. |
| Steel Viper | `steel-viper.survival`, concrete Survival subject, +20 XP. |
| Scientist | `scientist.interest` +10 XP and `scientist.science` +15 XP, concrete subjects. |
| Technician | `technician.interest` and `technician.technician`, +15 XP each, concrete subjects. |
| Merchant | `merchant.protocol`, concrete Protocol subject, +10 XP. |
| Laborer | `laborer.career` +15 XP and `laborer.interest` +10 XP, concrete subjects. |

Blood Spirit, Ice Hellion, the other five Invading packages, and the existing Warrior packages have no ordinary package award choices. Discovery uses the same Homeworld choice definitions and unresolved award templates, Invading descriptors, and caste descriptors as execution. Unified transactions retain the flat request and forward owner-specific choice maps. Homeworld history records the selections consumed by that package and preserves the relationship to the signed award or metadata entry. The Scientist and Star Adder regression checks the −60 XP Compulsion and Scientist Science +15 XP, preview and commit choice agreement, an internal JSON round trip, and atomic rejection of an unrelated caste choice.

The Fire Mandrill printed row specifies fixed WIL +25 XP followed by +75 and −20 XP allocations to “other” Attributes. The earlier WIL fixture did not establish the intended interpretation. Requests that allocate either variable grant to WIL are gated pending the source decision. The affected Natural Aptitude branches for Coyote, Fire Mandrill, and Goliath Scorpion continue to require governed destination support. Cloud Cobra's open other-Skill slot uses destinations supported by the current Clan resolver. Steel Viper birth-origin eligibility, Warrior and Phenotype contracts, and later-stage restrictions remain assigned to R2D and subsequent work. Unified Invading award routing remains assigned to R2E. Existing internal records are preserved without migration or missing-award backfill.

Focused verification passed 158 tests across 30 files. Exact `npm run check` passed lint, 803 unit tests across 123 files, and production build. A separate `npm run build` passed. Full `npm run test:integration` passed 27 tests across four files. The isolated Clan browser suite passed both tests and independently checked that Clan Continue remains disabled after a Clan selection. Production isolation passed at `/BT-Online-Compendium/` with and without `?clanSelectors=isolated`. Both routes excluded Clan options and selectors, kept Continue disabled in the incomplete Stage 0 form, retained Federated Suns and Independent, allowed the ComStar/WoB controls to be exercised, and served the favicon with HTTP 200. `git diff --check` passed. The original `debug.log` SHA-256 still matched `571FD43C86DA3DA859AD0D482B8F6BCC9F95019B332C7BF6151A040D010CCA89`.
