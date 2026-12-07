# Dual-Mode Chronology and Historical Eligibility Decisions

Status: APPROVED DESIGN — IMPLEMENTATION DEFERRED

This document records the accepted chronology and historical-eligibility
design. It is a planning contract, not an implementation authorization.

## Chronology modes

### Progression-derived Birth Year

The player establishes Campaign Year during Welcome and completes Life Module
progression. The application then calculates the minimum and maximum possible
age from the completed modules, derives the permitted Birth Year window, and
lets the player select an exact Birth Year during Final Touches. Historical
affiliation restrictions are validated against that selected Birth Year.

### Fixed Birth Year

The player establishes Birth Year and Campaign Date before Life Module
progression. The application calculates available development time, evaluates
birth-affiliation restrictions, constrains Stage 3 and Stage 4 choices, and
validates the completed chronology.

Calendar precision, exact DOB versus year-only input, Campaign Year/profile
synchronization, duration allocation, Fast Learner revalidation, conflicting
restrictions, backward navigation, save compatibility, and final validation
behavior remain unresolved design details.

## Shared duration policy

- Stage 0 has no elapsed duration.
- Stage 1 preserves the published ending age of 10.
- Stage 2 preserves the published ending age of 16 and published age exceptions.
- Stage 3 uses 100% of published duration normally; Fast Learner characters may
  use 75–100%.
- Stage 4 uses 75–100% for all characters.

Published module durations, XP costs, awards, prerequisites, and repetition
rules remain authoritative. The duration flexibility is an application
house-rule extension, not a correction to A Time of War. The existing G1h-B
Stage 4 campaign-deadline exception at the 50% threshold remains distinct from
ordinary 75% flexibility.

## Historical eligibility

Option C — Birth Era Filtering remains approved. Historical identity is
separate from mechanical package identity. The 67 canonical records and the
64-context historical coverage contract remain preserved. The explicit
Venusian Citizen restriction remains Birth Year <=3059. Unknown historical
dates do not become eligibility restrictions.

Comprehensive historical research is withdrawn. Future research is limited to
information necessary for character-creation functionality.

## Timing and boundary

Both chronology modes and historical-eligibility integration are deferred until
Stage 4 is complete. Stage 4 completion is the current priority. This deferred
workstream is not queued for immediate implementation or automatically included
in the next rollout.

No chronology or historical-eligibility implementation, schema change, ARD
change, player-facing filtering, or version change is authorized by this
decision record.
