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
| Elemental | 71 | Gated | Elemental Phenotype and downstream Clan training |
| Elemental-Advanced | 71 | Gated | Ghost Bear/Hell's Horses and Elemental-dependent eligibility |
| Aerospace or ProtoMech | 71 | Gated | Phenotype, service-era, ProtoMech mechanics, and Glass Jaw conflict |
| Aerospace-Naval | 71 | Gated | Snow Raven plus Aerospace Phenotype |
| Warrior Caste (Other) | 71 | Gated | Source-defined Warrior sub-caste identity not yet modeled |

The page 69 restrictions preserve the entry-era windows, Clan-specific
exceptions, Steel Viper Trueborn requirement, and Freeborn Phenotype rule.
They are not converted into guesses about missing chronology or Phenotype
state.

## Stage ownership

| Concern | Ownership | CL0-D disposition |
| --- | --- | --- |
| Caste fixed awards and open choices | Stage 0 | Implemented |
| Warrior sub-caste award rows | Stage 0, conditional on identity context | MechWarrior implemented; dependent rows gated |
| Phenotype selection and effects | Clan identity/progression boundary | Deferred; required by dependent sub-castes |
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

**Status: CL0-D Stage 0 caste ownership reconciled; dependent Warrior paths
remain explicitly gated.**
