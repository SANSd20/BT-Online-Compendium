# Clan Identity and Caste Foundation — Alpha Slice 118

CL0-A completes the bounded structural identity contract on top of the schema foundation. It does not activate Clan character creation, awards, Phenotypes, Fields, Life Modules, or player-facing Clan selection.

## Canonical state

- Clan identity: `affiliation.clan`
- Published Clan identity categories: Invading Clan (printed p. 69) and Homeworld Clan (printed p. 70).
- Canonical Invading Clan identities: Diamond Shark, Ghost Bear, Hell's Horses, Jade Falcon, Nova Cat, Snow Raven, and Wolf.
- Canonical Homeworld Clan identities: Blood Spirit, Cloud Cobra, Coyote, Fire Mandrill, Goliath Scorpion, Ice Hellion, Star Adder, and Steel Viper.
- Supported caste identifiers: `warrior`, `scientist`, `merchant`, `technician`, `laborer`
- Parent/category/identity relationships and committed/draft identity consistency are structurally validated. Every stored foundation record remains explicitly `support: unsupported` and carries Corrected Third Printing provenance (pp. 63, 69–70; caste foundation rule reference).
- No identity or caste record generates XP, chronology, awards, Attribute modifiers, Traits, Skills, or Phenotype effects.

## Compatibility and protection

`CharacterDefinition.clanIdentity` and `clanCaste` are optional, so legacy Inner Sphere, Point Buy, Archetype, and Life Modules saves decode without migration. The codec preserves these fields through save/export/import and snapshots. Structural validation rejects malformed records; valid but unsupported Clan records produce availability warnings. Final Review adds a blocker whenever either field is present, preventing unsupported Clan state from becoming ready for play.

## Deferred phases

Clan affiliation packages, caste restrictions and XP, Clan Phenotype selection, Field Aptitude, Clan Fields, Clan-specific Skills and Traits, Clan Life Modules, chronology, and player-facing Clan workflow remain deferred. The existing six Clan-dependent reference Fields are not promoted.

CL0-B may build on the identity contract to implement source-backed Stage 0 selection scaffolding. It must not treat structural identity validity as award or readiness support.

Source authority: *A Time of War — Corrected Third Printing* and applicable *A Time of War v4.0 Errata*. The Slice 116 affiliation/Phenotype audit remains unchanged and is committed alongside this foundation.
