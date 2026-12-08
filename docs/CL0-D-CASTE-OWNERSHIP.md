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
| Aerospace or ProtoMech | 71 | Gated | Phenotype, service-era, ProtoMech mechanics, and Glass Jaw conflict |
| Aerospace-Naval | 71 | Implemented and verified | Warrior caste, Snow Raven, and Aerospace Phenotype |
| Warrior Caste (Other) | 71 | Gated | Source-defined Warrior sub-caste identity not yet modeled |

The page 69 restrictions preserve the entry-era windows, Clan-specific
exceptions, Steel Viper Trueborn requirement, and Freeborn Phenotype rule.
They are not converted into guesses about missing chronology or Phenotype
state.

## Stage ownership

| Concern | Ownership | CL0-D disposition |
| --- | --- | --- |
| Caste fixed awards and open choices | Stage 0 | Implemented |
| Warrior sub-caste award rows | Stage 0, conditional on identity context | MechWarrior, Elemental, Elemental-Advanced, and Aerospace-Naval implemented; remaining rows gated |
| Phenotype selection and effects | Existing shared character contract; Clan-only eligibility is validated | Implemented and reconciled; dependent sub-caste selection remains gated |
| Field Aptitude and Clan Skill Fields | Clan progression / later training | Deferred; not invented in Stage 0 |
| Trueborn and Freeborn identity | Clan identity foundation | Preserved; downstream restrictions remain governed |
| Caste-specific Life Modules | Later Life Module stages | Not activated by CL0-D |

## Goliath Scorpion language

The page 70 ledger records Goliath Scorpion Battle Language as Warrior-caste
only and Russian as the alternative. The current package contract preserves
that condition in its source restrictions. A language-selection control is not
added here because the existing transaction does not yet own a general Clan
language-choice contract. Applying a language award without that contract
would invent both destination and transaction semantics.

The Goliath Scorpion row does not print a separate signed XP award for either
listed language. This is therefore a conditional language destination, not a
new +20 XP award. The existing Fire Mandrill secondary-language award remains
separate and is not reused for Goliath Scorpion.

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
- Aerospace/ProtoMech is one source row in the current catalog; separating
  ordinary Aerospace from ProtoMech requires a distinct identity contract.
- ProtoMech remains affected by the unresolved Aerospace Glass Jaw versus
  Trueborn Sibko restriction.
- Warrior Other has no independently modeled source identity contract.

These are preserved as exact dependencies. No chronology, Field acquisition,
ProtoMech resolution, or public Clan activation is introduced by CL0-D-R2.

## Preserved conflict and dependencies

- Aerospace Phenotype grants Glass Jaw.
- Trueborn Sibko prohibits Glass Jaw for ProtoMech warriors.
- No authoritative resolution of that conflict is available.
- Public Clan activation remains reserved for CL0-E.
- Stage 1-4 implementation, chronology, and historical eligibility remain
  outside CL0-D.

## Verification checkpoint

The CL0-D implementation adds focused coverage for fixed caste awards, required
open choices, provenance, atomic failure, and continued gating of dependent
Warrior sub-castes. The complete established unit, build, and browser checks
remain required before CL0-D is closed.

**Status: CL0-D-R3 Stage 0 Phenotype and Warrior eligibility integration
implemented and verified; Aerospace/ProtoMech separation, Warrior Other, and
Clan language selection remain explicitly gated.**
