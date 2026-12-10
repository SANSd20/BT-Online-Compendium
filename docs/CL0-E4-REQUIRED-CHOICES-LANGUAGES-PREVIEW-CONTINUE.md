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

## CL0-E4-R2D — Warrior, Phenotype and birth-origin contracts

R2C was formally closed at `06ab1baa22bf770f575078206d4528306c04bcc1` (tree `4ac8f0e905a2a9786f72f2488ad38896ee399c52`). Workflow `48245540829` succeeded and the user accepted all seven manual live checks. R2D started at this B22 checkpoint with clean ARD at `24e77517bc23725832caf692f075367f5d101898`. Both remote main heads matched by GitHub lookup.

Authority is the hash-verified Corrected Third Printing, pp. 69–71, 109, 121–122 and 126, and the hash-verified v4.0 errata of 17 November 2024. Page 71 owns the existing fixed caste awards. Page 69 owns the Ghost Bear, Elemental-Advanced, Aerospace-Naval, ProtoMech service-era, Steel Viper and Clan Title restrictions. Page 109 establishes Trueborn origin, initial Warrior caste, a required special Phenotype and eligibility for Bloodname. Later caste transfer and Bloodname acquisition are outside R2D. Page 121 limits Freeborn characters to Normal Human and requires Trueborn characters to choose one special Phenotype. Page 122 supplies the Trait table and Training Field effects.

All seven identities require Warrior caste. Both parent categories use the same rules, subject to named Clan restrictions.

| Warrior identity | Stage 0 eligibility and dependencies | Direct package | Unified route |
| --- | --- | --- | --- |
| MechWarrior | Trueborn and MechWarrior Phenotype. Ghost Bear requires the Fighter Pilot Field Aptitude substitution. | Existing fixed awards, with affected Ghost Bear execution gated | R2E |
| Elemental | Trueborn and Elemental Phenotype. Basic Ghost Bear Elemental remains gated pending reconciliation of the p. 69 substitution. | Existing fixed awards | R2E |
| Elemental-Advanced | Trueborn and Elemental Phenotype. Page 69 explicitly names Ghost Bear and Hell's Horses. | Existing fixed awards | R2E |
| Aerospace Warrior | Trueborn and Aerospace Phenotype. Ghost Bear is prohibited. | Existing shared Aerospace/ProtoMech award row with explicit Aerospace identity | Existing bounded router only. Individual Invading integration remains R2E. |
| ProtoMech Warrior | Aerospace Phenotype prerequisite, published Clan and service-era restrictions remain deferred, and CL0-D-EX01 gates execution. | Gated by Glass Jaw and Trueborn Sibko conflict | Gated |
| Aerospace-Naval | Trueborn, Snow Raven and Aerospace Phenotype. | Existing fixed awards | R2E |
| Warrior Other | Freeborn Normal Human or Trueborn with a compatible special Phenotype. Elemental remains gated pending a source decision. Ghost Bear and Steel Viper restrictions still apply. | Existing fixed awards | Existing bounded Homeworld route. Individual Invading integration remains R2E. |

Page 69 prohibits Ghost Bear Aerospace and specifies MechWarrior Phenotype with a Fighter Pilot Field Aptitude in place of MechWarrior Field Aptitude. Page 122 makes the aptitude a modifier to Skills in the selected Training Field. The existing Phenotype catalog ties MechWarrior to a single fixed aptitude and has no selection or replacement contract for this exception. R2D gates the affected path and grants no substitute automatically. The same p. 69 notes expressly allow Ghost Bear access to Elemental-Advanced training. R2D retains that bounded direct award path. Whether the substitution also bars the *basic* Elemental caste path remains a source decision. The Warrior Other row on p. 71 has no explicit Elemental disposition, while pp. 121–122 tie that Phenotype to Elemental training aptitude. The combination remains gated pending a decision about the relationship between Phenotype and that caste row.

| Phenotype | Attribute modifiers and maxima, STR/BOD/DEX/RFL/INT/WIL/CHA/EDG | Existing Traits and aptitude |
| --- | --- | --- |
| Normal Human | No modifiers. Maxima 8/8/8/8/8/8/9/9. | None. Canonical Freeborn option. |
| Aerospace | STR −1, BOD −1, DEX +2, RFL +2. Maxima 7/7/9/9/9/8/8/8. | G-Tolerance, Glass Jaw, Clan Fighter Pilot aptitude |
| Elemental | STR +2, BOD +1, DEX −1. Maxima 9/9/7/8/8/9/8/8. | Toughness, Elemental aptitude |
| MechWarrior | DEX +1, RFL +1. Maxima 8/8/9/9/8/8/9/8. | Clan MechWarrior aptitude |

The shared request adds optional canonical `birthOrigin` and consumes validated established origin when supplied by character state. Otherwise it requires explicit origin before execution. Conflicting origin is rejected before a prospective character is built. Existing saves keep their original origin and identity records without migration or award backfill. Stage 0 keeps choice validation, recognized identity, eligibility, unified execution coverage and public availability distinct. Missing data preserves earlier unsupported classifications. Steel Viper Warriors require Trueborn, and Freeborn non-Warrior eligibility still requires Normal Human and the applicable package choices. No birth-origin control or public Clan route is exposed.

The canonical catalog continues to supply modifier and maximum calculations, bonus Trait identity and Field Aptitude definitions. Direct Warrior rows retain their fixed signed XP. The existing Sibko operations retain responsibility for their applied Trait and training effects. Storing a Phenotype ID does not apply all of those effects. R2E must route outstanding Warrior packages and standalone Invading awards, apply the applicable Phenotype and origin effects with one owner per award, and verify atomic preview and commitment. R2D prevents new incomplete unified Invading commitments while preserving existing identity-only records and the standalone package operation. Chronology, historical filtering, associated training, Bloodname acquisition and Title mechanics remain deferred. UI-01 and UI-02 remain queued.

Verification in Windows Local Work passed 184 focused tests across 33 files, exact `npm run check` (lint, 819 unit tests across 123 files and production build), separate `npm run build`, and full `npm run test:integration` (27 across four files). Both isolated Clan browser tests passed, including disabled Continue after a Clan selection. The production build passed isolation at `/BT-Online-Compendium/` with both query variants, retained Federated Suns and Independent, exercised the ComStar/WoB controls and served the favicon with HTTP 200. `git diff --check` passed. The focused run covered source prohibition, governed gates, missing and conflicting origin, direct atomic rejection, persisted origin and Phenotype, standalone Invading packages and the Scientist plus Star Adder ownership case.

## CL0-E4-R2E — Unified transaction corrective integration

R2D was formally closed at ACC commit `244f0fd3c22333ccc598c102f6b83b7c0e0070a7`, tree `856eea0823d803e318e1e0df2c9f1509f039f08d`. [Deployment workflow 48389748368](https://github.com/SANSd20/BT-Online-Compendium/actions/runs/48389748368) succeeded. Local Work DNS prevented automated live verification, and the user confirmed all three revised manual live checks and authorized closure. This is the R2E starting B22 checkpoint. ARD is read-only at `24e77517bc23725832caf692f075367f5d101898`. The approved standing [change-based live acceptance policy](VERIFICATION.md#live-deployment-acceptance) applies to future deployments. Automated verification stays in force.

The transaction uses the hash-verified Corrected Third Printing and v4.0 errata and carries forward the accepted R2A–R2D source dispositions. Validate the request, prior package state, established origin and affiliation context, and package-owned choices first. Resolve Universal language on an isolated character or reuse a compatible existing resolution. Set canonical caste, origin and Phenotype context. Execute parent, individual Clan, caste or Warrior, and Phenotype grants in that order. The individual executor assigns its identity after applying its awards, so Warrior validation can use the actual committed individual package. Validate the complete isolated result before either preview or commitment. An operation failure discards the whole prospective result. An unsupported ProtoMech request returns the existing failed transaction shape with zero operations.

| Application owner | Contribution and provenance |
| --- | --- |
| Universal Stage 0 | Existing 850 XP lifecycle, fixed English +20 and the separate affiliation-language +20 resolved to the parent’s English. A matching prior resolution is reused. A conflicting context or resolution is rejected. |
| Parent Clan package, pp. 69–70 | Invading cost 75 XP or Homeworld cost 50 XP, plus the accepted fixed awards and parent package history. The canonical parent context supplies English and no generic secondary language. |
| Individual Clan executor, pp. 69–70 | All seven Invading and eight Homeworld packages use their existing award executors, zero additional package cost, signed awards and individual history. Nova Cat Japanese +5 and Fire Mandrill secondary-language +20 are separate individual awards. Goliath Scorpion language remains metadata. |
| Caste or Warrior package, p. 71 | Exactly one applicable package, zero additional cost, existing fixed and choice awards. Caste history records the consumed choice ID, normalized destination, XP and package provenance. Individual choice history uses the existing structured package record. |
| Phenotype table, pp. 121–122 | Attribute modifiers and maxima are derived from the catalog. Aerospace G-Tolerance and Glass Jaw, and Elemental Toughness, use sourced zero-XP grants with their modeled TP values. Canonical Field Aptitude state carries the selected association to the catalog’s −1 TN rule. Normal Human receives no special effects. The granted Traits retain their points when Final Review recalculates ledger totals. |
| Birth origin, p. 109 | Consume validated canonical origin or require explicit origin and record its published provenance. The origin state governs initial caste and Phenotype eligibility. Trueborn Crèche retains its later-stage Trait award ownership. Bloodname and Title acquisition remain downstream. |

All supported Warrior routes use existing direct packages. This includes MechWarrior, Elemental, Elemental-Advanced for Ghost Bear and Hell’s Horses, non-Ghost Bear Aerospace, Snow Raven Aerospace-Naval and eligible Warrior Other. ProtoMech remains gated by CL0-D-EX01. Ghost Bear’s MechWarrior Fighter Pilot substitution, basic Ghost Bear Elemental and Warrior Other with Elemental remain gated. The R2C governed Cloud Cobra, Coyote, Fire Mandrill and Goliath Scorpion branches remain unresolved. Conflicting pre-existing Phenotype grants halt the prospective transaction. Existing identity-only records remain readable and receive a warning for missing individual history. They are excluded from recommitment and receive no automatic awards or migration.

R2F begins from the accepted R2E checkpoint and owns independent integrated acceptance across the supported transaction matrix, persistence, award ownership, gates and public isolation. Deferred chronology, Clan Fields and training progression, player-facing E4 work, and UI-01/UI-02 stay outside R2E. The existing public and development-only selector boundaries stay in force.

R2E verification passed 218 focused tests across 35 files, exact `npm run check` (lint, 851 unit tests across 124 files, and production build), a separate production build, 27 browser tests across four files, both isolated Clan browser tests, and `git diff --check`. The built application passed isolation at `/BT-Online-Compendium/` with and without `?clanSelectors=isolated`, including Welcome button styling, Federated Suns and Independent availability, the ComStar/WoB reset and default cycle, favicon HTTP 200 and absence of favicon console errors.

The unified matrix used Freeborn Normal Human Warrior Other with all seven Invading packages and checked each signed individual award against the accepted R2B expectations. Homeworld cases covered Blood Spirit, Fire Mandrill and Goliath Scorpion with Freeborn Warrior Other, Cloud Cobra Merchant, Coyote Technician, Ice Hellion Laborer, Star Adder Scientist and Trueborn Steel Viper Warrior Other. Trueborn Warrior cases covered Snow Raven MechWarrior, Aerospace and Aerospace-Naval, Hell’s Horses Elemental, and both Ghost Bear and Hell’s Horses Elemental-Advanced. Tests compared repeated preview and commitment after normalizing generated IDs and timestamps and checked internal JSON persistence. Negative cases covered wrong parent, missing or conflicting origin, missing or foreign choices, governed choices, identity-only recommitment, prohibited Ghost Bear and Steel Viper paths, CL0-D-EX01, and a Phenotype grant conflict after the package operations. The matrix is representative.

## CL0-E4-R3A - Mechanical integrity and validation

R2E is formally closed at ACC commit `d9547db311871a8819fa9c6a4048da4c23ab1b80`, tree `d6987bc0c0c20cdb75a6fd9e7103ceec8a005883`. [Deployment workflow 48402323685](https://github.com/SANSd20/BT-Online-Compendium/actions/runs/48402323685) succeeded. The user confirmed all three change-based manual live checks and approved closure. The [approved change-based live acceptance policy](VERIFICATION.md#live-deployment-acceptance) and existing automated verification requirements remain in force.

The R2F independent review is complete. The 25 positive runtime cases and established suites passed. R2F made no repository modifications. Integrated mechanical acceptance remained blocked by four confirmed integrity defects, outstanding source interpretations and mechanical coverage gaps. Original CL0-E4 remains paused.

| Approved sequence | Scope |
| --- | --- |
| R3A | Mechanical integrity and validation |
| R3B | Source interpretation and eligibility |
| R3C | Remaining mechanical coverage |
| R3D | Independent integrated mechanical acceptance rerun |

UI-01 (duplicate No Sub-affiliation options) and UI-02 (excessive Stage 0 vertical spacing below ComStar/WoB controls) are approved for the rollout immediately after successful R3D integrated acceptance and before original CL0-E4 resumes.

### R2F reproductions and R3A corrections

Both local PDFs matched the ARD source manifests at ARD HEAD `24e77517bc23725832caf692f075367f5d101898`. Corrected Third Printing SHA-256 is `32D9B06655D1A0A108CD7F6B6ED9EFDA41A9673671E9ADEB285A02A5B769EF37`. A Time of War Errata v4.0 (17 November 2024) SHA-256 is `998141687F3F71F8347DA46FC4C2A87C9595CF37B75CAFDB0EEBB88301E453EF`. The governing printed pages are 62 (Universal), 69–71 (parent, individual and caste package awards and restrictions), 109 (Trueborn and Bloodname eligibility), and 121–122 (Phenotype and Field Aptitude). The errata did not supersede the provisions used for these corrections.

| Finding | Reproduced on the R2E checkpoint | R3A contract |
| --- | --- | --- |
| R2F-01 | Removing English left Snow Raven Freeborn Normal Human Warrior Other preview validated with zero errors and no English entry. | Universal reuse verifies the selected module and its 850 XP history, compatible affiliation resolution, and individually sourced mandatory ledger contributions. English includes separate fixed +20 and parent-language +20 contributions. Perception +10 and fixed Attributes retain original ownership. Later separately sourced XP and Optimization do not invalidate the original contributions. |
| R2F-02 | Internal import accepted Blood Spirit history with BOD omitted or changed from +25 to -999 and accepted Snow Raven Aerospace with Field Aptitude and Glass Jaw missing. | The prospective transaction and internal import reconcile unified completion evidence, canonical identities, package histories and costs, exact signed grants, consumed choices and destinations, source-owned ledger entries, and metadata-only language. Aerospace's mandatory Traits and Field Aptitude are checked against the Phenotype catalog. A recognized unified record fails atomically if required evidence is absent or inconsistent. |
| R2F-03 | Freeborn Blood Spirit preview validated independently with active Property, Extra Income, or Title. | Both Clan parents reject active Property and Extra Income. Clan Title requires Trueborn origin and the active Trueborn Trait. Award application guards prohibited canonical Trait destinations. Existing lawful Trueborn Title is preserved and Stage 0 grants no Title or Bloodname. |
| R2F-04 | Invalid parent returned eligible and unified supported before preview threw a property-access TypeError. Coyote Natural Aptitude/Computers plus missing Survival reported only incomplete. | The evaluator validates canonical parent and identity relationships and reports supplied malformed, foreign or governed choices while retaining missing-choice reasons. Preview and commit reject malformed requests through structured eligibility errors. Distinctness checks compare the supplied selections when enough selections exist. |

Original grants are reconciled by package provenance and signed contributions. Current effective XP can reflect separately sourced later adjustments. Existing standalone package paths, Optimization and identity-only import compatibility are preserved. The legacy identity-only warning and recommitment safeguards still apply. There is no automatic repair or backfill.

The existing schema distinguishes a unified completion claim through its dedicated birth-origin provenance or, for special Phenotypes, its dedicated Phenotype provenance. An older standalone record can have the same canonical identity and parent, individual and caste package history as a unified record. This was observed in the established Blood Spirit and Ice Hellion progression suites. A record stripped of all distinguishing unified evidence therefore cannot be unambiguously classified from that remaining shape. R3A preserves the existing standalone compatibility contract. A stronger distinction for those files requires an explicit compatibility and persistence decision.

### Remaining gates

R3B owns the Freeborn specialist award mapping, Cloud Cobra other-Skill distinctness, Fire Mandrill variable WIL interpretation, basic Ghost Bear Elemental eligibility, and Warrior Other with Elemental. R3C owns expanded Cloud Cobra other-Skill coverage, Coyote and Goliath Scorpion Natural Aptitude branches, Fire Mandrill Natural Aptitude/Any, and the Ghost Bear Fighter Pilot Field Aptitude substitution. CL0-D-EX01 remains gated. Chronology and later-stage training remain deferred. Public Clan creation, public Clan import, and Clan Continue remain disabled.

### R3A verification

Windows Local Work reproduced the R2F defects from an isolated archive of the exact R2E starting commit. On the R3A worktree, all 34 new regression tests passed. Focused coverage passed 318 tests across 41 files. Exact `npm run check` passed lint, 885 unit tests across 125 files, TypeScript and the production build. Separate `npm run build` passed. Full `npm run test:integration` passed 27 tests across four files. Both isolated Clan browser tests passed, including disabled Clan Continue.

The production build was served locally under `/BT-Online-Compendium/`. Both default and `?clanSelectors=isolated` routes displayed Public Alpha B22 and the local build's R2E base revision. Neither exposed Clan options or selectors. Both rejected public Clan JSON import, preserved the Welcome controls, exposed Federated Suns and Independent, preserved the ComStar/WoB reset and default cycle, and served the favicon with HTTP 200 and no browser console errors. `git diff --check` passed. ACC remains uncommitted at the R2E checkpoint. ARD remained clean and read-only. The existing untracked `debug.log` retained SHA-256 `571FD43C86DA3DA859AD0D482B8F6BCC9F95019B332C7BF6151A040D010CCA89`.

## CL0-E4-R3A-R1 - Strict Record Integrity

R3A originally preserved import compatibility for legacy Clan identity-only development records and standalone mechanical fixtures. In the R3A-R1 handoff the user confirmed that the character generator had never been completed or released to players and that no production legacy character records require backward compatibility. The user explicitly approved Option C, Strict Record Integrity, superseding that compatibility decision at the completed-record and character import boundaries.

Before the correction, removing birth-origin provenance and Blood Spirit BOD award history from a completed Freeborn Normal Human record allowed internal import. R1 explicitly invokes strict validation at unified completion and character import. The existing mechanical reconciliation verifies Universal, parent, individual, caste or Warrior, birth origin, signed grants, choices, ledger provenance, Phenotype, Field Aptitude, and applicable language or metadata evidence. Package evidence still routes a record through integrity validation after the distinguishing provenance is removed. Internal import rejects ambiguous, identity-only, and standalone fixtures offered as completed records. Public Clan import remains prohibited, including for records with Clan package evidence and missing identity.

Standalone package mechanics remain testable in memory. Legitimate unfinished Clan drafts use the existing explicit Clan sub-affiliation draft and early Stage 0 state, with no committed Clan package evidence or later-stage history. Such a draft remains eligible for internal import and fails a completed-record check. Ordinary unfinished drafts remain readable. R1 adds no new format, migration, automatic repair, award backfill, or record deletion. The integrity check verifies mechanical consistency from retained evidence and provides no cryptographic authentication.

The parent and caste award resolver in `src/domain/character/clanParentOrCasteAwards.ts` supplies both the executor and the integrity check. The existing canonical individual package and Phenotype definitions remain the authorities for their respective awards. Updated tests replace superseded character-import expectations while retaining serialized fixture, mechanical award, progression and duplicate-prevention assertions. The Optimization round trip now starts from a complete unified record before later Clan training.

Windows Local Work verification on the combined change passed 39 integrity regressions, including the original 34, and 323 focused tests across 41 files. Exact `npm run check` passed lint, 890 unit tests across 125 files, TypeScript and production build. The separate production build passed. Full browser integration passed 27 tests across four files, and isolated Clan browser verification passed 2 tests with Clan Continue disabled. Local production B22 passed on the default and isolated-query routes, including Clan exclusion and public import rejection, Federated Suns and Independent availability, ComStar/WoB reset, and favicon HTTP 200. `git diff --check` passed. The combined changes remain uncommitted for checkpoint review.

R2E closure, R2F blocked acceptance, the approved R3 sequence, CL0-D-EX01, downstream gates and the change-based live verification policy remain in force. UI-01 and UI-02 remain queued after successful R3D and before original E4 resumes.


## CL0-E4-R3B - Approved source interpretation implementation

R3A/R1 formally closed at `65572ed501f78c181e721c6fadc32d4dd1005be2`, tree `1807c4a8441ccd9e45990970e7b0eee52cea79bf`, after [successful deployment 48415822658](https://github.com/SANSd20/BT-Online-Compendium/actions/runs/48415822658). The user confirmed all three manual live checks and accepted automated persistence evidence because ordinary draft export/import was unavailable in the public application. Option C strict records and the change-based live policy remain in force.

R3B source reconciliation is complete. The user approved R3B-01 through R3B-05. The [Rules Interpretation Decision Record](RULES-INTERPRETATION-DECISIONS.md) owns approved reasoning and source provenance, including the existing CL0-D-EX01. Shared Warrior eligibility now separates ordinary Freeborn specialist awards from special Phenotype effects, enables both approved Ghost Bear Elemental paths, and permits otherwise eligible Elemental Warrior Other. Direct Stage 0 execution rejects a second caste package. Shared Homeworld choice validation rejects Cloud Cobra's fixed Protocol duplicate and Fire Mandrill variable WIL. Strict reconstruction uses these same rules and rejects the superseded Cloud Cobra combination. Published awards, birth-origin requirements and ownership are preserved.

R3C follows checkpoint review. Implement only the five remaining coverage items documented in the decision record under subsequently authorized scope. Preserve the separate Freeborn Ghost Bear Aerospace and Freeborn Steel Viper Warrior Other gates, CL0-D-EX01 and deferred chronology and training. Integrated mechanical acceptance remains blocked pending R3D. Original E4 is paused. UI-01 and UI-02 remain queued for immediately after successful R3D and before E4 resumes.


### R3B verification

Verified in Windows Local Work. Focused coverage passed 350 tests across 41 files. The final exact `npm run check` passed lint, 917 unit tests across 125 files, TypeScript and build. Separate `npm run build` passed. Full browser integration passed 27 tests across four files, and isolated Clan browser verification passed 2 tests including disabled Clan Continue. The local production build passed both routes under `/BT-Online-Compendium/`, including the isolated query. B22, ordinary affiliations and Independent, ComStar/WoB reset, Welcome styling and favicon HTTP 200 were verified. Clan selectors were absent, public Clan imports were rejected, and there were no browser console errors.

The integration regressions exercised all three ordinary Freeborn specialist rows, Ghost Bear standard Trueborn and Freeborn and advanced Trueborn, and four approved Warrior Other Phenotype/origin pairings. Exact signed caste grants, one-package ownership, direct and unified execution, preview/commit agreement and internal round trips passed. Cloud Cobra tests covered canonical duplicates, different supported Interest and Protocol destinations, external stacking, Appraisal's resolver gate with incomplete input and rejection of the superseded completed record. Fire Mandrill tests covered WIL in both slots, normalized collisions, exact signed history and provenance, and strict import. Existing Option C and Optimization suites passed. Coverage is targeted and does not claim every Clan, Phenotype and caste combination.

Existing expectations superseded by approval were the standard Ghost Bear Elemental execution gate (R3B-04), the Warrior Other Elemental eligibility and execution gates (R3B-05), and Fire Mandrill WIL mechanical-gate classification (R3B-03). The prior Steel Viper denial still holds. `git diff --check` passed. No commit or deployment was made.


### R3B B23 checkpoint verification

The accepted R3B changes were prepared as `0.1.0-alpha.165-b23`. Final verification passed 350 focused tests across 41 files, exact `npm run check` with 917 unit tests across 125 files, the separate production build, 27 browser tests across four files, and two isolated Clan browser tests. The local B23 production build passed the base and isolated-query routes. Clan selectors were absent, public Clan import was rejected, and Welcome, ordinary affiliations, Independent, ComStar/WoB reset and favicon checks passed. Isolated development Clan Continue remained disabled. Deployment and live confirmation are separate checkpoint evidence.
