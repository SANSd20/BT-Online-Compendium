# CL0-C Individual Clan and Order UI Contract

## Implemented individual packages

The internal Stage 0 transaction path supports the source-complete fixed-award
Homeworld Clan packages and explicit concrete choices currently implemented by
the accepted contract:

- Blood Spirit
- Ice Hellion
- Coyote
- Fire Mandrill
- Cloud Cobra
- Goliath Scorpion
- Star Adder
- Steel Viper

Both preserve the canonical Homeworld identity, parent relationship, printed
page 70 provenance, fixed signed awards, package history, persistence, and
exactly-once commitment behavior. The selected choices are recorded in package
history and survive JSON round trips. The parent package and caste foundation
remain separate transactions. Caste award execution is not enabled.

All eight canonical Homeworld identities now have bounded internal transaction
paths. Cloud Cobra resolves Theology/Any through an explicit Theology subject;
Goliath Scorpion resolves Exceptional Attribute/INT through the canonical
parameterized Trait identity. Steel Viper's Survival/Any requirement is
resolved through an explicit concrete Survival subject. Unsupported caste,
Field Aptitude, service-era, and public-activation dependencies remain gated.

## ComStar/WoB UI decisions

- The obsolete future-release notice is removed.
- Checking `ComStar or WoB` selects ComStar by default.
- Selecting Word of Blake replaces the default ComStar selection.
- Unchecking clears the uncommitted order selection and dependent choices.
- The existing 50-XP order package, prerequisites, pending choices, validation,
  and transaction boundary are unchanged.
- Saved committed Word of Blake state remains governed by persisted character
  state; no automatic nearest-state resolution is introduced.

## Next dependency

CL0-D must provide the governed choice and dependency contracts needed by the
remaining choice-bearing individual packages. Public Clan creation, caste
award execution, Clan Fields, Field Aptitude, and later Life Module stages
remain disabled or deferred.
