# CL0-E2 — Eligibility, Support Classifications and Chronology Boundaries

## Contract

The internal Stage 0 evaluator separates identity recognition, executable
mechanics, Stage 0 eligibility, required-choice completion, committed Stage 0,
public availability, downstream support, and full character readiness. A
recognized identity is not automatically executable, and an executable Stage 0
transaction is not a public or fully ready character.

The evaluator returns `eligible`, `incomplete`, `invalid`, or
`mechanically-unsupported`. It is consumed by the CL0-E1 preview and commit
builder, so invalid or incomplete requests fail before any award operation can
apply. The public Clan gate remains disabled and derived classifications are not
persisted.

## Coverage and boundaries

The canonical identity inventory is seven Invading Clans, eight Homeworld Clans,
five primary castes, and three modeled Warrior identities. Supported Clan
Phenotypes are Aerospace, Elemental, and MechWarrior. Ordinary Aerospace Warrior
requests remain independently supported. ProtoMech Warrior remains explicitly
gated by CL0-D-EX01: the Aerospace Phenotype Glass Jaw award conflicts with the
Trueborn Sibko restriction; no award is removed or fabricated.

Required choices are classified as incomplete until supplied. Existing package
award machinery remains authoritative for concrete destination validation,
XP accounting, provenance, duplicate prevention, and atomic rollback.

## Homeworld service-era disposition

The accepted Homeworld package source is Corrected Third Printing p. 70,
`homeworld-clan-eligibility`. The current package records also cite the shared
Clan restrictions and service-era dependency. Service-era, Field Aptitude, Clan
Fields, and later training requirements are downstream or chronology-dependent;
they are not silently waived and are not invented as Stage 0 dates. They remain
explicit dependencies for later integration. The deferred dual-mode chronology
design and historical eligibility contract remain unchanged.

## Downstream and public boundaries

Stage 0 eligibility does not establish Stage 1–4 support, Final Review
readiness, historical eligibility, or public activation. CL0-E3 owns player-facing
selectors; CL0-E4 owns required-choice and Continue integration; CL0-E5 owns
persistence/navigation/Final Review; CL0-E6 owns accessibility and controlled
local activation. No Clan selector is exposed by this checkpoint.

## Verification

Focused coverage verifies classification separation, incomplete choices, the
ProtoMech exception, and independent Aerospace Warrior support. The existing
CL0-E1 transaction, identity, package, caste, phenotype, language, persistence,
ordinary-affiliation, and ComStar/WoB suites remain regression coverage; a full
verification run is required before this uncommitted checkpoint is accepted.
