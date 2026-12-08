# CL0-E1 — Unified Clan Stage 0 Transaction

CL0-E1 adds an internal, non-player-facing orchestration boundary for a complete Clan Stage 0 request.

## Contract

`ClanStage0Request` identifies the Invading or Homeworld parent, canonical Clan identity, primary caste, Clan Phenotype, optional Warrior identity, and source-defined choices. `buildClanStage0Transaction` returns the prospective result without mutating the supplied character. `previewClanStage0` uses the same path for inspection; `applyClanStage0Affiliation` validates and commits only a successful transaction.

## Execution order

The orchestration prepares the canonical Clan foundation and affiliation, then reuses the existing transaction operations in dependency order:

1. Parent Clan package.
2. Primary caste, or the applicable Warrior identity package.
3. Homeworld-specific package when the parent category is Homeworld Clan.

Existing award resolution, destination validation, XP accounting, package history, and provenance machinery remain authoritative. No parallel award catalog was added.

## Boundaries

The contract remains internal. It does not expose Clan creation, change global support classifications, modify Final Review, or activate downstream Clan Life Modules. ProtoMech continues to reject atomically under CL0-D-EX01. The Homeworld service-era dependency remains outside this orchestration and is not inferred or removed.

The formal CL0-D closure record remains authoritative. CL0-E2 is responsible for explicit eligibility and support classifications before any player-facing exposure.
