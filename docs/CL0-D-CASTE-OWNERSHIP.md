# CL0-D Clan Caste Ownership

## Scope

This document records the CL0-D Stage 0 reconciliation for the five canonical
Clan castes and the published Warrior sub-caste rows. Source authority is the
Corrected Third Printing, with applicable Errata v4.0 and the accepted Stage 0
source ledgers on printed pages 69-71.

Public Clan creation remains disabled. These records describe the internal
transaction boundary only and do not activate later Life Modules.

## Five-caste inventory

| Caste | Page 71 package | Stage 0 status | Required choices |
| --- | --- | --- | --- |
| Warrior | MechWarrior is the currently executable Warrior row | Implemented and regression-tested | None in the row |
| Scientist | Scientist Caste | Implemented and regression-tested | Interest/Any +10; Science/Any +15 |
| Technician | Technician Caste | Implemented and regression-tested | Interest/Any +15; Technician/Any +15 |
| Merchant | Merchant Caste | Implemented and regression-tested | Protocol/Any +10 |
| Laborer | Laborer Caste | Implemented and regression-tested | Career/Any +15; Interest/Any +10 |

All fixed Attribute, Trait, and concrete Skill awards are applied through the
existing destination-award machinery. Open Skill choices are required before
commit, preserve page 71 provenance, and fail atomically when incomplete.
The caste rows have no separate module XP cost on page 71.

## Warrior sub-castes

| Published row | Page | Current status | Boundary |
| --- | --- | --- | --- |
| MechWarrior | 71 | Implemented | Existing supported Warrior transaction |
| Elemental | 71 | Implemented and verified | Warrior caste plus Elemental Phenotype; later Clan training remains downstream |
| Elemental-Advanced | 71 | Implemented and verified | Warrior caste, Elemental Phenotype, and Ghost Bear/Hell's Horses |
| Aerospace or ProtoMech | 71 | Aerospace implemented; ProtoMech gated | Explicit internal identity separates Aerospace from ProtoMech; Aerospace Phenotype is required; ProtoMech retains the Glass Jaw conflict |
| Aerospace-Naval | 71 | Implemented and verified | Warrior caste, Snow Raven, and Aerospace Phenotype |
| Warrior Caste (Other) | 71 | Implemented and verified | Warrior caste identity with the published fixed awards; no unsupported choices invented |

The page 69 restrictions preserve the entry-era windows, Clan-specific
exceptions, Steel Viper Trueborn requirement, and Freeborn Phenotype rule.
They are not converted into guesses about missing chronology or Phenotype
state.

## Stage ownership

| Concern | Ownership | CL0-D disposition |
| --- | --- | --- |
| Caste fixed awards and open choices | Stage 0 | Implemented |
| Warrior sub-caste award rows | Stage 0, conditional on identity context | MechWarrior, Elemental, Elemental-Advanced, Aerospace-Naval, Aerospace, and Warrior Other implemented; ProtoMech remains gated |
| Phenotype selection and effects | Existing shared character contract; Clan-only eligibility is validated | Implemented and reconciled; dependent sub-caste selection remains gated |
| Field Aptitude and Clan Skill Fields | Clan progression / later training | Deferred; not invented in Stage 0 |
| Trueborn and Freeborn identity | Clan identity foundation | Preserved; downstream restrictions remain governed |
| Caste-specific Life Modules | Later Life Module stages | Not activated by CL0-D |

## Clan language-selection contract

The page 70 ledger records Goliath Scorpion Battle Language as Warrior-caste
only and Russian as the alternative. CL0-D-R5 adds a package-owned language
selection contract with those two canonical identities. Battle Language is
rejected for non-Warrior castes; Russian remains the alternative without a
Warrior-only restriction.

The Goliath Scorpion row does not print a separate signed XP award or explicit
proficiency increment for either listed language. The selection is therefore
persisted as package-owned language metadata and does not create a Language
Skill ledger entry or invented XP. The existing Fire Mandrill secondary-
language award remains separate and is not reused for Goliath Scorpion.

## CL0-D-R2 boundary

The existing Phenotype contract is source-backed and persisted: Normal Human,
Aerospace, Elemental, and MechWarrior identities retain their modifiers,
maximums, granted Traits, Clan-only eligibility, Field Aptitude metadata, and
validation behavior. It is shared character infrastructure and is not
duplicated by CL0-D-R2.

The remaining Warrior rows stay gated for specific reasons rather than because
their fixed page 71 awards are absent:

- Elemental and Elemental-Advanced require Phenotype, Clan identity, and
  source-specific training/Clan restrictions.
- Aerospace-Naval requires Snow Raven identity and Aerospace Phenotype.
- Aerospace/ProtoMech remains one published award row, but the internal
  `aerospace-warrior` and `protomech-warrior` identities require explicit
  selection so ordinary Aerospace execution does not inherit ProtoMech gates.
- ProtoMech remains affected by the unresolved Aerospace Glass Jaw versus
  Trueborn Sibko restriction.
- Warrior Other is an independently persisted internal identity with only the
  published page 71 fixed awards.

These are preserved as exact dependencies. No chronology, Field acquisition,
ProtoMech resolution, or public Clan activation is introduced by CL0-D-R2.

## Preserved conflict and dependencies

- Aerospace Phenotype grants Glass Jaw.
- Trueborn Sibko prohibits Glass Jaw for ProtoMech warriors.
- No authoritative resolution of that conflict is available.
- Existing combined saves without an explicit internal Warrior identity remain
  valid legacy data; new execution requires an explicit identity for the shared
  Aerospace/ProtoMech row rather than silently choosing one.
- Public Clan activation remains reserved for CL0-E.
- Stage 1-4 implementation, chronology, and historical eligibility remain
  outside CL0-D.

## Verification checkpoint

The CL0-D implementation adds focused coverage for fixed caste awards, required
open choices, provenance, atomic failure, and continued gating of dependent
Warrior sub-castes. The complete established unit, build, and browser checks
remain required before CL0-D is closed.

## CL0-D-R4 checkpoint

CL0-D-R4 adds the bounded internal identity separation and executes the ordinary
Aerospace branch of the published shared row. ProtoMech remains atomically gated
because the Aerospace Phenotype grants Glass Jaw while Trueborn Sibko prohibits
it for ProtoMech Warriors. Warrior Other executes its printed fixed awards and
does not invent a choice contract. These changes remain internal; public Clan
creation is disabled.

Verification covers explicit identity selection, shared-row provenance,
ProtoMech atomic gating, Warrior Other awards, persistence-compatible model
fields, Goliath Scorpion Warrior-only language selection, JSON round trips, and
regression behavior. CL0-D-R6 remains integrated caste acceptance.

## CL0-D-R5 checkpoint

CL0-D-R5 implements the bounded Clan language-selection contract required by
the Page 70 Goliath Scorpion record. It preserves the distinction between a
language identity selection and a signed Language Skill award: no XP or
proficiency is invented where the source does not specify one. The selection,
restriction, provenance, package history, and JSON persistence are verified.

**Status: CL0-D-R5 implemented and locally verified; ProtoMech conflict remains
gated and CL0-D-R6 integrated caste acceptance remains next.**

## Formal CL0-D closure

CL0-D is closed with the approved exception `CL0-D-EX01`.

CL0-D-R1 through CL0-D-R7 are completed and accepted. The five primary castes
and seven modeled Warrior identities are represented; six Warrior pathways are
executable. Normal Human, Aerospace, Elemental, and MechWarrior Phenotypes,
required choices, conditional awards, atomic package transactions, duplicate
prevention, XP accounting, persistence, provenance, and the reconciled Clan
language inventory are accepted against the current implementation.

### CL0-D-EX01 — ProtoMech Phenotype Rules Conflict

This remains an unresolved published-rules conflict: Aerospace Phenotype grants
Glass Jaw, while Trueborn Sibko prohibits Glass Jaw for ProtoMech Warriors. The
affected ProtoMech pathway remains explicitly gated. The implementation keeps
an independent ProtoMech identity, rejects the invalid transaction atomically,
applies no partial awards, removes no Trait automatically, and invents no
exception or bypass. Ordinary Aerospace Warrior execution remains supported.

The exception does not block CL0-D closure, but it continues to block affected
ProtoMech creation and must remain preserved through CL0-E, CL0-F, and later
development. Accepting this exception does not authorize changing the published
rules.

## Preserved boundaries and continuation

Field Aptitude, Clan Skill Fields, caste-specific downstream training, and
remaining Clan Life Modules retain their later-stage ownership. Dual-mode
chronology and historical eligibility remain deferred. Legitimate downstream
readiness gates remain in force. Public Clan activation remains disabled.

CL0-E — Player-facing Stage 0 Integration — is the next milestone. It must
provide player-facing Clan identity, parent and individual Clan selection,
caste and Warrior sub-caste selection, applicable Phenotype and language
selection, required package choices, preview, commitment, validation,
persistence, public activation controls, and preservation of `CL0-D-EX01`.

## Accepted evidence

The closure relies on the unchanged application checkpoint
`71e1364a14c1ee3c7fd409f07f1f1809f4e28314`:

- CL0-D-R6: 20 focused files / 76 tests; 118 unit files / 748 tests; `npm run
  check`; production build; browser integration 27/27; `git diff --check`.
- CL0-D-R7: 8 focused files / 151 tests; complete Stage 0 Clan language source
  reconciliation; no repository changes.

**Status: CL0-D closed with approved exception CL0-D-EX01. CL0-E remains next;
public Clan activation and ProtoMech creation remain disabled where gated.**
