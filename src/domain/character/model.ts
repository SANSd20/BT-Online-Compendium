import type { GmException, RulesSnapshot, SourceCitation } from '../rules/model'
import type { AffiliationLanguageSelectorGroupId } from '../lifeModules/affiliations'
import type { ConditionalPackageDraftState } from '../lifeModules/model'
import type { ClanBirthOriginState, ClanCasteState, ClanCareerContext, ClanFieldAptitudeState, ClanIdentityState } from './clanIdentity'
import type { ClanSubAffiliationDraftState } from './clanSubAffiliation'
import type { ClanPackageHistoryRecord } from './clanPackageHistory'
import type { ClanSubAffiliationId, ClanWarriorIdentity } from './clanIdentity'
import type { ClanEligibilityResult } from './clanEligibility'

export type CreationMethod = 'archetype' | 'point-buy' | 'life-modules'
export type CharacterStatus = 'draft' | 'ready-for-final-validation' | 'finalized'
export type ProvenanceKind =
  | 'published'
  | 'derived'
  | 'player-choice'
  | 'gm-override'
  | 'imported'

export interface ProvenanceRecord {
  id: string
  kind: ProvenanceKind
  description: string
  source?: SourceCitation
}

export interface XpAward {
  id: string
  xp: number
  provenanceId: string
}

export interface AttributeLedgerEntry {
  attributeId: string
  accumulatedXp: number
  purchasedLevel: number | null
  phenotypeModifier: number
  sourceAwards: XpAward[]
}

export interface TraitLedgerEntry {
  traitId: string
  displayName?: string
  accumulatedXp: number
  attainedTp: number | null
  active: boolean
  identityId?: string
  parameters: Record<string, string | number | boolean>
  sourceAwards: XpAward[]
}

export interface SkillAddress {
  skillId: string
  parameter?: {
    kind: string
    value: string
  }
}

export interface SkillLedgerEntry {
  address: SkillAddress
  displayName?: string
  accumulatedXp: number
  level: number | null
  specialty?: string
  notes?: string[]
  sourceAwards: XpAward[]
}

export interface LifeModuleSkillPurchaseRecord {
  id: string
  address: SkillAddress
  displayName: string
  xp: number
  level: number | null
  proposedAt: string
  provenanceId: string
}

export interface LifeModuleSpecialtyRecord {
  id: string
  address: SkillAddress
  displayName: string
  specialty: string
  xp: number
  state: 'proposed' | 'committed' | 'removed' | 'replaced'
  gmApproval: 'required' | 'approved'
  proposedAt: string
  committedAt?: string
  removedAt?: string
  provenanceId: string
}

export interface Identity {
  id: string
  name: string
  kind: 'primary' | 'alternate'
}

export interface AffiliationHistoryEntry {
  affiliationId: string
  role: 'birth' | 'final' | 'historical' | 'order'
  effectiveDate?: string
  provenanceId: string
}

export type EquipmentOwnership = 'Owned' | 'Issued'

export interface EquipmentItem {
  id: string
  catalogItemId?: string
  displayName: string
  quantity: number
  ownership: EquipmentOwnership
  entryKind?: 'published-package' | 'manual' | 'catalog'
  costPerItemCBills?: number
  totalCostCBills?: number
  equipmentRating?: {
    tech: EquipmentRatingCode | null
    availability: EquipmentRatingCode | null
    legality: EquipmentRatingCode | null
  }
  catalogSnapshot?: EquipmentCatalogSnapshot
  affiliationCode?: string
  personalProperty?: boolean
  issuerOrEmployer?: string
  reviewState?: 'recorded' | 'gm-review'
  publishedOwnershipLabel?: string
  publishedCostCBills?: number
  publishedAdditionalCostCBills?: number
  publishedWeightKg?: number
  rulesPages?: number[]
  source?: SourceCitation
  notes?: string[]
  location?: string
  carriedNote?: string
  carried: boolean | null
  provenanceId: string
}

export type EquipmentRatingCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F'

export type EquipmentCatalogSourceStatus = 'audited-core' | 'example-backed'

export interface EquipmentCatalogSnapshot {
  snapshotVersion?: 2
  displayName?: string
  costCBills?: number
  categoryPath: string[]
  sourceKey: string
  sourceStatus: EquipmentCatalogSourceStatus
  affiliationCode?: string | null
  rawRatingStatus?: 'preserved' | 'not-supplied-in-audit'
  rawEquipmentRating?: string
  rawAvailabilityCodes?: string[]
  normalizedEquipmentRating: {
    tech: EquipmentRatingCode | null
    availability: EquipmentRatingCode | null
    legality: EquipmentRatingCode | null
  }
  metadata: Record<string, string | number | boolean>
  notes?: string[]
}

export type EquipmentAffiliationCategory = 'inner-sphere' | 'periphery' | 'clan'

export interface EquipmentAccessProfile {
  enabled: boolean
  affiliationCategory: EquipmentAffiliationCategory
  nativeAffiliationCode: string
}

export interface PersonalDescription {
  physicalDescription: string
  backgroundNotes: string
  homeworld: string
  residence?: string
  heightCm?: number
  weightKg?: number
  hairColor?: string
  eyeColor?: string
  gender?: 'Male' | 'Female' | 'Nonbinary' | 'Other'
}

export interface FinalTouchesState {
  version: 1
  enteredAt: string
  startingCBillSource: 'wealth-trait'
  startingCBillTotal: number
  spentCBillTotal: number
  remainingCBillTotal: number
  wealthTpUsed: number
  equippedTpUsed: number
  maxTechRating: EquipmentRatingCode
  maxAvailabilityRating: EquipmentRatingCode
  maxLegalityRating: EquipmentRatingCode
  issuedGearEnabled: boolean
  equipmentAccessProfile?: EquipmentAccessProfile
  equipmentReviewState: 'equipment-draft' | 'ready-for-equipment-review'
  provenanceId: string
}

export interface RecordSheetValue<T> {
  value: T | null
  status: 'supported' | 'unsupported'
  sources: string[]
  missing?: string[]
}

export interface CharacterRecordSheet {
  attributes: Array<{ attributeId: string; score: RecordSheetValue<number>; linkModifier: RecordSheetValue<number>; xp: number; legal: boolean }>
  skills: Array<{ displayName: string; skillId: string; parameter?: string; specialty?: string; sourcePage?: number; level: RecordSheetValue<number>; xp: number; links: RecordSheetValue<string[]>; tnComplexity: RecordSheetValue<string> }>
  traits: Array<{ traitId: string; displayName: string; tp: number | null; xp: number; sourcePage?: number; parameters: Record<string, string | number | boolean>; effects: RecordSheetValue<string[]> }>
  combat: {
    standardDamage: RecordSheetValue<number>
    fatigueDamage: RecordSheetValue<number>
    movement: { walk: RecordSheetValue<number>; run: RecordSheetValue<number>; sprint: RecordSheetValue<number>; climb: RecordSheetValue<number>; crawl: RecordSheetValue<number>; evade: RecordSheetValue<number>; swim: RecordSheetValue<number> }
    initiative: RecordSheetValue<string>
    toughness: RecordSheetValue<string>
  }
  equipment: Array<{ id: string; displayName: string; quantity: number; ownership: EquipmentOwnership; costCBills: number; ratings: EquipmentItem['equipmentRating']; effects: RecordSheetValue<string[]> }>
  outstanding: string[]
}

export type VehicleOwnership = 'Assigned' | 'Owned'

export interface VehicleEntry {
  id: string
  catalogVehicleId?: string
  vehicleLevelTraitId: string
  identityId: string
  ownership: VehicleOwnership
  customVehicleTraitId?: string
  provenanceId: string
}

export interface CreationXpState {
  starting: number
  remaining: number
  allocated: number
}

export interface LifeModuleXpPool {
  starting: number
  spent: number
  remaining: number
}

export type LifeModulePhase =
  | 'stage-0-universal'
  | 'stage-0-affiliation'
  | 'stage-1-selection'
  | 'stage-1-resolution'
  | 'stage-1-prerequisite-review'
  | 'alpha-partial-stop'
  | 'stage-2-selection'
  | 'stage-2-resolution'
  | 'stage-2-prerequisite-review'
  | 'alpha-stage-2-stop'
  | 'stage-3-selection'
  | 'stage-3-resolution'
  | 'stage-3-prerequisite-review'
  | 'alpha-stage-3-stop'
  | 'stage-4-selection'
  | 'stage-4-resolution'
  | 'stage-4-prerequisite-review'
  | 'alpha-stage-4-stop'
  | 'alpha-final-review'
  | 'ready-for-final-touches'

export interface ResolvedLifeModuleDestination {
  type: 'attribute' | 'trait' | 'skill'
  targetId: string
  displayName: string
  parameter?: {
    kind: string
    value: string
  }
  parameters?: Record<string, string | number | boolean>
}

export interface PendingLifeModuleAward {
  id: string
  moduleId: string
  provenanceId?: string
  awardId: string
  kind: 'language-choice' | 'affiliation-skill-choice' | 'any-skill-choice' | 'multi-skill-choice' | 'modeled-skill-choice' | 'flexible-xp' | 'related-skill-prerequisite'
  description: string
  xpPerGrant: number
  remainingGrants: number
  allocationMode?: 'fixed-grants' | 'pool'
  remainingXp?: number
  maxXpPerTarget?: Partial<Record<'attribute' | 'trait' | 'skill', number>>
  allowedTargetTypes: Array<'attribute' | 'trait' | 'skill'>
  excludedTargetIds?: string[]
  allowedTargetIds?: string[]
  distinctDestinations?: boolean
  allowedDestinationKeys?: string[]
  choiceSource?: AffiliationLanguageSelectorGroupId
  /** Optional dependency on an earlier choice in the same transaction. */
  dependsOn?: import('../lifeModules/model').LifeModuleChoiceDependency
  requiredSkillId?: string
  skillFieldChoice?: {
    fieldId: string
    componentId: string
  }
  skillFieldPrerequisiteChoice?: {
    fieldId: string
    prerequisiteId: string
    eligibleSkillKeys: string[]
  }
  source: SourceCitation
}

export interface ResolvedLifeModuleAward {
  id: string
  moduleId: string
  awardId: string
  kind: PendingLifeModuleAward['kind']
  xp: number
  destination: ResolvedLifeModuleDestination
  provenanceId: string
  resolvedAt: string
  source: SourceCitation
}

export interface LifeModuleChoiceGrantRequirement {
  moduleId: string
  provenanceId?: string
  awardId: string
  requiredGrants: number
  requiredXp?: number
  allocationMode?: 'fixed-grants' | 'pool'
}

export interface LifeModulePrerequisiteIssue {
  id: string
  moduleId: string
  prerequisiteId: string
  description: string
  status: 'outstanding' | 'satisfied' | 'waived' | 'gm-override'
  finalValidationRequired: boolean
}

export interface SkillFieldGrantRecord {
  id: string
  schoolModuleId: string
  fieldId: string
  displayName: string
  category: 'basic' | 'advanced' | 'special'
  purchaseCostXp: number
  xpPerSkill: number
  chronologyYears: number
  selectedAt: string
  provenanceId: string
  source: SourceCitation
  variableSkillChoices?: Array<{
    componentId: string
    destination: ResolvedLifeModuleDestination
  }>
  prerequisiteSkillChoices?: Array<{
    prerequisiteId: string
    destination: ResolvedLifeModuleDestination
    gmApprovalRequired: true
  }>
  prerequisiteWaivers?: Array<{
    prerequisiteId: string
    sourceModuleId: string
    description: string
  }>
}

export interface ClanWarriorFieldSkillAllocationRecord {
  id: string
  awardId: string
  moduleId: string
  fieldId: string
  destination: ResolvedLifeModuleDestination
  xp: 25
  provenanceId: string
  source: SourceCitation
  allocatedAt: string
}

export interface CareerFieldSkillAllocationRecord {
  id: string
  awardId: string
  moduleId: string
  fieldId: string
  destination: ResolvedLifeModuleDestination
  xp: number
  provenanceId: string
  source: SourceCitation
  allocatedAt: string
}

export interface LifeModuleFinalAllocationRecord {
  id: string
  destination: ResolvedLifeModuleDestination
  xp: number
  allocatedAt: string
  provenanceId: string
}

export interface LifeModuleOptimizationRecord {
  id: string
  destination: ResolvedLifeModuleDestination
  beforeXp: number
  afterXp: number
  returnedXp: number
  reason: 'excess-xp' | 'modeled-maximum' | 'negative-trait-threshold' | 'negative-trait-positive-xp'
  appliedAt: string
  provenanceId: string
}

export interface LifeModuleOpposedTraitResolutionRecord {
  id: string
  positiveTraitId: string
  negativeTraitId: string
  positiveBeforeXp: number
  negativeBeforeXp: number
  remainingXp: number
  resolvedAt: string
  provenanceId: string
}

export interface LifeModuleAdditionalTraitXpRecord {
  id: string
  traitId: string
  displayName: string
  parameters: Record<string, string | number | boolean>
  beforeXp: number
  afterXp: number
  gainedXp: number
  appliedAt: string
  provenanceId: string
}

export interface LifeModuleFinalReviewState {
  version: 1
  enteredAt: string
  readiness: 'review-required' | 'ready-for-final-touches'
  allocationPool: {
    starting: number
    allocated: number
    optimizationReturned: number
    remaining: number
  }
  allocations: LifeModuleFinalAllocationRecord[]
  optimizations: LifeModuleOptimizationRecord[]
  /** Added in Slice 85; absent on older Alpha saves. */
  opposedTraitResolutions?: LifeModuleOpposedTraitResolutionRecord[]
  /** Added in Slice 90; absent on older Alpha saves. */
  additionalTraitXp?: LifeModuleAdditionalTraitXpRecord[]
  /** Added in Slice 98; absent on older Alpha saves. */
  skillPurchases?: LifeModuleSkillPurchaseRecord[]
  /** Added in Slice 98; absent on older Alpha saves. */
  specialties?: LifeModuleSpecialtyRecord[]
  negativeTraitXpPurchase: {
    capXp: number
    purchasedXp: number
    uiStatus: 'deferred'
  }
}

export interface LifeModuleCreationState {
  awardResolutionVersion: 0 | 1
  awardSelectorVersion?: 1
  source: SourceCitation
  startingAllotment: 'standard' | 'gm-adjusted'
  phase: LifeModulePhase
  currentStage: 0 | 1 | 2 | 3 | 4
  moduleXp: LifeModuleXpPool
  selectedModuleIds: string[]
  selectedSkillFields: SkillFieldGrantRecord[]
  /** Added in Slice 138; absent on older Alpha saves. */
  clanWarriorFieldSkillAllocations?: ClanWarriorFieldSkillAllocationRecord[]
  /** Added in Slice 139; absent on older Alpha saves. */
  careerFieldSkillAllocations?: CareerFieldSkillAllocationRecord[]
  masterSkillFieldGoalId?: string
  stage0AffiliationContext?: string
  /** Explicit UI selection. Absent preserves pre-Slice-80 saves, whose combined context includes its sub-affiliation. */
  stage0SubAffiliation?: string
  affiliationLanguage?: string
  /** Added for Independent nearest-state Language contracts; contextual only. */
  independentNearestStateContext?: string
  /** Added for Independent nearest-state or named-state Language awards. */
  independentSecondaryLanguage?: string
  orderAffiliation?: 'comstar' | 'word-of-blake'
  orderNearestStateContext?: string
  orderSecondaryLanguage?: string
  orderTechnicianSubskill?: string
  pendingAwards: PendingLifeModuleAward[]
  conditionalPackageDraft?: ConditionalPackageDraftState
  resolvedAwards: ResolvedLifeModuleAward[]
  choiceGrantRequirements: LifeModuleChoiceGrantRequirement[]
  prerequisiteIssues: LifeModulePrerequisiteIssue[]
  /** Added for deferred source-defined eligibility; absent on older saves. */
  deferredEligibility?: import('./deferredEligibility').DeferredEligibilityRecord[]
  stopState: 'not-eligible' | 'alpha-partial-stop' | 'alpha-stage-2-stop' | 'alpha-stage-3-stop' | 'alpha-stage-4-stop'
  finalReview?: LifeModuleFinalReviewState
  limitations: string[]
}

export interface CharacterXpState {
  creation: CreationXpState
  earnedGameplayUnspent: number
}

export interface ArchetypeAllocationSnapshot {
  attributeXp: number
  traitXp: number
  skillXp: number
  totalXp: number
}

interface ArchetypeAdjustmentBase {
  id: string
  targetId: string
  beforeValue: number
  afterValue: number
  beforeXp: number
  afterXp: number
  xpDelta: number
  sourceFoundationId: string
  provenanceId: string
  awardId: string
  createdAt: string
  modifiedAt: string
  note?: string
}

export interface ArchetypeLevelAdjustmentRecord extends ArchetypeAdjustmentBase {
  targetType: 'attribute' | 'skill'
  operation: 'increase' | 'decrease'
}

export interface ArchetypeSkillSwapSnapshot {
  targetId: string
  address: SkillAddress
  displayName: string
  level: number
  xp: number
}

export interface ArchetypeSkillSwapAdjustmentRecord extends ArchetypeAdjustmentBase {
  targetType: 'skill'
  operation: 'skill-swap'
  sourceSkill: ArchetypeSkillSwapSnapshot & {
    sourceAwardId: string
  }
  replacementSkill: ArchetypeSkillSwapSnapshot & {
    catalogArchetypeId: string
    catalogSource: SourceCitation
  }
}

export type ArchetypeAdjustmentRecord =
  | ArchetypeLevelAdjustmentRecord
  | ArchetypeSkillSwapAdjustmentRecord

export interface ArchetypeFoundationState {
  version: 2
  kind: 'source-backed-preset'
  archetypeId: string
  displayName: string
  source: SourceCitation
  foundationProvenanceId: string
  accounting: {
    model: 'shared-point-buy'
    costTableSource: SourceCitation
    publishedXpTotal: number
    evaluatedAllocation: ArchetypeAllocationSnapshot
    differenceFromPublishedXp: number
  }
  adjustmentLedger: ArchetypeAdjustmentRecord[]
  customizationStatus: 'original-package' | 'controlled-adjustments'
  notes: Array<{ code: string; message: string }>
}

export interface CreationState {
  method: CreationMethod
  status: CharacterStatus
  /** Explicit campaign reference year; absent on older saves until supplied by the player. */
  campaignYear?: number
  rulesSnapshot: RulesSnapshot
  resolvedChoiceIds: string[]
  gmExceptions: GmException[]
  archetype?: ArchetypeFoundationState
  pointBuy?: {
    source: SourceCitation
    costTableSource: SourceCitation
    rulesProvenanceId: string
    costProvenanceId: string
    startingAllotment: 'standard' | 'gm-adjusted'
    limitations: string[]
  }
  lifeModules?: LifeModuleCreationState
  finalTouches?: FinalTouchesState
}

export interface LifeModuleHistoryEntry {
  moduleId: string
  displayName: string
  stage: 0 | 1 | 2 | 3 | 4
  costXp: number
  baseCostXp?: number
  fieldCostXp?: number
  chronologyYears?: number
  actualDurationYears?: number
  partialDurationReason?: 'campaign-deadline' | 'capellan-substitution'
  sourceRelationId?: string
  repeatPolicy?: {
    sameModuleRepeat: 'allowed' | 'deferred'
    repeatCost: 'full-module-cost'
    repeatAwards: {
      skills: 'repeat'
      flexibleXp: 'repeat'
      attributes: 'first-occurrence-only'
      traits: 'first-occurrence-only'
    }
  }
  selectedAt: string
  provenanceIds: string[]
  source: SourceCitation
  notes: string[]
}

export type StasisCheckKind = 'freezing-brain' | 'freezing-body' | 'annual' | 'power-interruption'
export interface StasisCheckOutcome {
  id: string
  kind: StasisCheckKind
  modifier: number
  outcome: 'success' | 'failure'
  bodBefore: number
  intBefore: number
  bodLoss: number
  intLoss: number
  fatal: boolean
  medtechEligible?: boolean
  medtechMoS?: number
  intervention?: 'none' | 'prevented-death' | 'failed'
}
export interface StasisHistoryEvent {
  id: string
  source: SourceCitation
  provenanceId: string
  startYear: number
  durationYears: number
  biologicalAgeDays: number
  freezing: { brain: StasisCheckOutcome; body: StasisCheckOutcome }
  annualChecks: StasisCheckOutcome[]
  powerInterruptions: StasisCheckOutcome[]
  thawStatus: 'not-thawed' | 'thawed' | 'forced-thaw'
  attributeLosses: { BOD: number; INT: number }
  survivalStatus: 'survived' | 'fatal' | 'unresolved'
  unresolvedConditions: string[]
  ancientModifier?: number
  notes: string[]
}

export interface PlayStateFoundation {
  schemaVersion: 1
  initializedAt: string
}

export interface FinalizedCharacterSnapshot {
  id: string
  characterId: string
  createdAt: string
  sourceVersion: string
  readiness: 'ready-for-play'
  character: CharacterDefinition
  recordSheet: CharacterRecordSheet
  provenanceIds: string[]
}

export interface CharacterDefinition {
  id: string
  displayName: string
  createdAt: string
  updatedAt: string
  creation: CreationState
  xp: CharacterXpState
  attributes: AttributeLedgerEntry[]
  traits: TraitLedgerEntry[]
  skills: SkillLedgerEntry[]
  identities: {
    primaryIdentityId: string
    entries: Identity[]
  }
  affiliations: AffiliationHistoryEntry[]
  /** Optional Slice 118 foundation; presence never activates Clan creation. */
  clanIdentity?: ClanIdentityState
  /** Added in Alpha Slice 165-B1; internal only and never award-applying. */
  clanSubAffiliationDraft?: ClanSubAffiliationDraftState
  /** Added in Alpha Slice 165-B5; internal non-authoritative history contract only. */
  clanPackageHistory?: ClanPackageHistoryRecord[]
  /** Added in Alpha Slice 165-B7; internal committed specific-Clan identity only. */
  clanSubAffiliationId?: ClanSubAffiliationId
  /** Added in Alpha Slice 165-B2; internal eligibility result only. */
  clanEligibility?: ClanEligibilityResult
  clanCaste?: ClanCasteState
  /** Internal Stage 0 identity for the source-shared Aerospace/ProtoMech row or Warrior Other. */
  clanWarriorIdentity?: ClanWarriorIdentity
  /** Source-defined Clan language selection metadata; not a signed Skill award. */
  clanLanguageSelections?: ClanLanguageSelection[]
  clanBirthOrigin?: ClanBirthOriginState
  clanCareerContext?: ClanCareerContext
  clanFieldAptitude?: ClanFieldAptitudeState
  /** Added in Slice 141; internal package provenance only. */
  clanAffiliationPackageId?: string
  clanCastePackageId?: string
  phenotypeId: string
  lifeModuleHistory: LifeModuleHistoryEntry[]
  chronology: ChronologyEntry[]
  /** Added in G1h-A; absent on older Alpha saves. */
  chronologyProfile?: ChronologyProfile
  stasisHistory?: StasisHistoryEvent[]
  inventory: EquipmentItem[]
  cBills: number
  vehicles: VehicleEntry[]
  provenance: ProvenanceRecord[]
  personalDescription?: PersonalDescription
  playState?: PlayStateFoundation
  finalizedSnapshots?: FinalizedCharacterSnapshot[]
}

export interface ClanLanguageSelection {
  id: string
  language: 'Goliath Scorpion Battle Language' | 'Russian'
  packageId: string
  source: SourceCitation
}

export type ChronologyMode = 'fixed-dob' | 'progression-derived'
export interface ChronologyProfile {
  version: 1
  mode: ChronologyMode
  fixedDob?: string
  campaignReferenceDate?: string
  campaignReferenceYear?: number
  campaignReferencePrecision?: 'year' | 'date'
  derivedAgeYears?: number
  birthDateRange?: { earliest: string; latest: string }
}
export interface ChronologyEntry {
  date: string
  eventId: string
  provenanceId: string
  operation?: 'ADD_YEARS' | 'SET_AGE'
  ageBefore?: number
  ageAfter?: number
  normalDurationYears?: number
  elapsedDurationYears?: number
  partialDurationReason?: 'campaign-deadline' | 'capellan-substitution'
  moduleId?: string
  stage?: 0 | 1 | 2 | 3 | 4
  sourceRelationId?: string
  source?: SourceCitation
}
