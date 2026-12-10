# Rules Interpretation Decision Record

## Purpose and authority

This record preserves the reasoning, evidence, approval, scope and verification of rules interpretations adopted by the AToW Online Compendium. Published rules and applicable errata establish the source evidence. This document is the durable project authority for approved interpretations within each entry's scope. Implementation records track delivery, verification and outstanding work.

The initial entries use *A Time of War*, Corrected Third Printing (ARD `source.atow-corrected-third-printing`, SHA-256 `32D9B06655D1A0A108CD7F6B6ED9EFDA41A9673671E9ADEB285A02A5B769EF37`) and *A Time of War Errata v4.0*, 17 November 2024 (ARD `source.atow-v4-errata`, SHA-256 `998141687F3F71F8347DA46FC4C2A87C9595CF37B75CAFDB0EEBB88301E453EF`). Page numbers refer to printed pages. R3B found no applicable erratum for these five dispositions. Resolve any disagreement against the identified edition and applicable errata before proposing a change.

## Classifications, status and maintenance

| Classification | Meaning |
| --- | --- |
| Explicit published rule | The authoritative text directly establishes the requirement. |
| Strong source-supported inference | The sources support a preferred reading, with a remaining inferential step. |
| Ambiguous source interpretation | Multiple readings remain plausible and the approved choice settles project behavior. |
| Approved house rule | The user approves a rule beyond or departing from published evidence. |
| Approved implementation exception | A bounded handling of a source conflict or implementation constraint approved by the user. |

**Proposed** awaits approval. **User-approved** establishes scope and intent. **Implemented** means behavior is present. **Verified** requires recorded check results. **Deferred** assigns work to a later checkpoint. **Unresolved** requires evidence or a decision. **Superseded** retains the prior decision's rationale and points to its replacement.

At each relevant durable checkpoint, add or update the entry with its stable ID, exact source provenance, alternatives and consequences, approval, scope, dependencies, and implementation and verification status. Preserve the original rationale and link superseding entries in both directions. If new evidence conflicts with an approved interpretation, record the conflict, reassess related decisions and obtain approval before changing behavior. Historical decisions outside this initial inventory remain at their existing authorities.

## Decision index

| ID | Scope |
| --- | --- |
| [R3B-01](#r3b-01--freeborn-specialist-stage-0-awards) | Freeborn ordinary Warrior award mapping |
| [R3B-02](#r3b-02--cloud-cobra-other-skill-distinctness) | Other Skill selection within Cloud Cobra |
| [R3B-03](#r3b-03--fire-mandrill-variable-attributes) | Three distinct Attribute award destinations |
| [R3B-04](#r3b-04--basic-ghost-bear-elemental) | Ghost Bear standard and advanced Elemental |
| [R3B-05](#r3b-05--warrior-other-phenotype-eligibility) | Otherwise eligible Phenotypes with Warrior Other |
| [CL0-D-EX01](#cl0-d-ex01--protomech-glass-jaw-conflict) | Approved ProtoMech execution gate |

The R3B implementation handoff individually approved R3B-01 through R3B-05 following read-only reconciliation. Each is implemented and verified in the R3B working tree. The [E4 implementation record](CL0-E4-REQUIRED-CHOICES-LANGUAGES-PREVIEW-CONTINUE.md#cl0-e4-r3b---approved-source-interpretation-implementation) tracks delivery and verification.

## R3B-01 — Freeborn specialist Stage 0 awards

**Question and evidence.** The pp. 69–71 Clan tables assign fixed XP by caste or sub-caste. The p. 71 rows supply no general Phenotype prerequisite column. Pages 109 and 121 establish initial Trueborn Warrior caste and special Phenotype, and Normal Human for Freeborn. Freeborn Sibko on pp. 77–78 names ordinary Aerospace, Elemental and MechWarrior branches and waives applicable Field Phenotype prerequisites from p. 95. The waiver belongs to **Freeborn Sibko**. The earlier attribution to Clan Apprenticeship is superseded. Page 69 restricts Aerospace-Naval to Aerospace Snow Ravens and contains separate Steel Viper, Ghost Bear and ProtoMech provisions.

**Alternatives and approval.** A strict matching-Phenotype model leaves Freeborn specialists with Warrior Other XP. A later-specialization model grants Other now and applies specialist training only later. The user approved Option B, awarding one applicable ordinary MechWarrior, Elemental or Aerospace Stage 0 row to an eligible Freeborn Normal Human. This best reconciles award ownership by initial sub-caste with the existence of Freeborn specialists. The exact Stage 0 linkage is a strong source-supported inference with moderate confidence.

**Scope and dependencies.** Use the existing p. 71 awards and preserve normal Attribute modifiers and maxima. No special Phenotype Trait or aptitude is granted, and Other cannot stack. Advanced Elemental and Aerospace-Naval remain unavailable to Freeborn, and CL0-D-EX01 remains. Steel Viper Freeborn Warrior Other and Freeborn Ghost Bear Aerospace remain closed pending separate interpretation. See R3B-04 and R3B-05. Later training and chronology remain deferred.

## R3B-02 — Cloud Cobra other-Skill distinctness

**Question and evidence.** The p. 70 Cloud Cobra row gives Theology Interest +20, Protocol/Cloud Cobra +20, and +10 to another Skill. Pages 141 and 147 distinguish concrete Skill/Subskill entries and subject-specific Interest. A specialty is not a separate entry. The book supplies no exact canonical identity rule for the word “other.”

**Alternatives and approval.** Excluding only Theology permits the fixed Protocol to receive +30. Excluding the entire Interest family forbids otherwise separate subjects. The user approved Option C, excluding both exact destinations already awarded by this package while permitting other concrete Skills and Subskills, including distinct Interest and Protocol subjects where supported. This is a strong source-supported inference with moderate-to-high confidence.

**Scope and dependencies.** Compare canonical destinations and reject specialty-based circumvention. Independent package contributions may stack. Preserve +20/+20/+10 and package-owned history. The previously accepted fixed-Protocol stacking combination is superseded and rejected under Option C strict records, with no repair, migration or XP redistribution. R3C owns expanded resolver coverage such as Appraisal.

## R3B-03 — Fire Mandrill variable Attributes

**Question and evidence.** The rendered p. 70 row grants WIL +25 and repeats “other Attribute” for +75 and −20. This strongly excludes WIL from both variable slots. The text does not expressly say whether those two slots may select the same non-WIL Attribute.

**Alternatives and approval.** Allowing overlap produces one +55 net variable grant. The user approved Option B, three distinct Attribute destinations, preserving a separate benefit and penalty. WIL exclusion is a strong source-supported inference with high confidence. Mutual distinctness is an approved interpretation with moderate confidence.

**Scope and dependencies.** Keep the existing canonical Attribute catalog, amounts and signed provenance. A WIL selection or a normalized slot collision is invalid. The earlier unresolved WIL classification is superseded. Fire Mandrill Natural Aptitude/Any remains R3C work.

## R3B-04 — Basic Ghost Bear Elemental

**Question and evidence.** The p. 69 notes exclude Ghost Bear Aerospace Phenotype, describe the MechWarrior replacement aptitude in a single Fighter Pilot Field Skill, and restrict advanced Elemental training to Ghost Bear and Hell’s Horses. Page 71 has separate standard and advanced award rows. Page 79 recognizes Ghost Bear Elemental Trueborns and treats advanced training as an alternative to standard training. Pages 121–122 assign ordinary Elemental effects and aptitude.

**Alternatives and approval.** An advanced-only reading excludes the ordinary route despite the standard training alternative. A blanket MechWarrior-only reading also conflicts with the recognition of Ghost Bear Elemental Trueborns. The user approved Option B, both standard and advanced Elemental for eligible Ghost Bear Trueborns, and standard with Normal Human for Freeborn under R3B-01. This is a strong source-supported inference with high confidence for the Trueborn standard route. The earlier basic-route gate is superseded.

**Scope and dependencies.** Grant one matching p. 71 row, retain ordinary Elemental effects when applicable and preserve Hell’s Horses advanced eligibility. BOD 6+, DEX 4+, RFL 4+ and WIL 4+ apply to later advanced Sibko. The Fighter Pilot substitution applies only to the affected Ghost Bear MechWarrior Phenotype, never Elemental or Normal Human. R3C owns its representation. Ghost Bear Aerospace and CL0-D-EX01 remain closed.

## R3B-05 — Warrior Other Phenotype eligibility

**Question and evidence.** The p. 71 Warrior Caste (Other) row grants BOD +75, STR +50, DEX +50, RFL +50, CHA −25 and Reputation −75 XP with no exclusive Phenotype stated. Pages 109 and 121–122 independently govern origin and Phenotype. Pages 77–79 govern later training separately.

**Alternatives and approval.** Mandatory specialist matching would exclude otherwise eligible special Phenotypes from Other. An exclusive list would require a rule absent from the table. The user approved Option A, Other with any otherwise eligible Phenotype. This is a strong source-supported inference with moderate confidence. The former Elemental-specific gate is superseded.

**Scope and dependencies.** Normal Human is available to eligible Freeborn. Aerospace, Elemental and MechWarrior are available to otherwise eligible Trueborn. Grant exactly the Other row and the applicable canonical Phenotype effects. Clan restrictions and independent aptitude gates prevail. Other confers no later training entitlement or advanced status. See R3B-01 and R3B-04.

## CL0-D-EX01 — ProtoMech Glass Jaw conflict

**Evidence and alternatives.** The Aerospace Phenotype grants Glass Jaw on p. 122. The p. 95 ProtoMech Field requires Aerospace, and the p. 79 Trueborn Sibko prohibits Glass Jaw for ProtoMech Warriors. Removing the Trait or overriding the prohibition would change a published requirement. The existing approved implementation exception recognizes the identity and gates affected execution. Independent eligible Aerospace remains supported.

**Status and scope.** Approved before R3B and retained. See the original [CL0-D exception record](CL0-D-CASTE-OWNERSHIP.md#cl0-d-ex01--protomech-phenotype-rules-conflict) for provenance. R3B adds no resolution. The exception and applicable R3B regressions are covered by the E4 verification record.

## Pending questions and coverage

Freeborn Ghost Bear Aerospace and the reach of the Steel Viper Freeborn sub-caste restriction to Warrior Other remain unresolved and gated. The R3C mechanical backlog is expanded Cloud Cobra Skill resolution, Coyote Natural Aptitude branches, Fire Mandrill Natural Aptitude/Any, Goliath Scorpion Natural Aptitude branches, and the single Ghost Bear Fighter Pilot Field Skill substitution. These coverage items are separate from the two unresolved source questions.
