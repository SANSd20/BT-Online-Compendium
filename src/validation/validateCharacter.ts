import type { CharacterDefinition, LifeModuleOptimizationRecord } from '../domain/character/model'
import { getCoreArchetype } from '../domain/archetypes/coreArchetypes'
import {
  archetypeSkillAddressId as archetypeSkillTargetId,
  findKnownSafeSkillSwapTarget,
} from '../domain/archetypes/skillSwapTargets'
import {
  POINT_BUY_ATTRIBUTE_MAXIMUMS,
  XP_COST_TABLE_SOURCE,
  getPointBuySkill,
  getPointBuyTrait,
  standardSkillXpCost,
} from '../domain/pointBuy/catalog'
import {
  calculateArchetypeAdjustmentNetXp,
  calculateNegativeTraitXp,
  calculatePointBuyAllocatedXp,
  evaluateSharedXpAccounting,
  standardAttributeXpCost,
} from '../domain/pointBuy/calculations'
import type { ValidationIssue, ValidationResult } from './model'
import { getConditionalLifeModulePackage, getLifeModule } from '../domain/lifeModules/catalog'
import type { LifeModuleAward, LifeModuleDefinition, LifeModulePrerequisite } from '../domain/lifeModules/model'
import { knownPendingChoiceValues, modeledSkillChoiceOptions, pendingOpenSubject } from '../domain/lifeModules/awardOptions'
import { isOpenSubjectSkillId, openSkillSubjectDestination } from '../domain/skillFields/openSkillSubjects'
import {
  COMSTAR_ORDER_ID,
  INDEPENDENT_ID,
  ORDER_AFFILIATION_IDS,
  WORD_OF_BLAKE_ORDER_ID,
  getLifeModuleAffiliationContextByAffiliationId,
  getLifeModuleLanguageSelectorOptions,
  resolveLifeModuleAffiliationContext,
} from '../domain/lifeModules/affiliations'
import { stage3SchoolClassification, stage3SchoolEligibility, usedStage3SchoolFamilies } from '../domain/lifeModules/stage3Schooling'
import { capellanCitizenshipEligibility } from '../domain/lifeModules/capellanRestrictions'
import { getSkillField, skillFieldCost } from '../domain/skillFields/catalog'
import { attributeLegality } from '../domain/character/attributeLegality'
import { getMasterSkillFieldGoal } from '../domain/skillFields/goalCatalog'
import {
  FAST_SKILL_XP_COSTS,
  SLOW_SKILL_XP_COSTS,
  deriveAttributeLevel,
  deriveSkillLevel,
  deriveTraitPointsForTrait,
  characterSkillProgression,
  finalReviewDestinationKey,
  getFinalReviewBlockers,
  getModeledOpposedTraitConflicts,
  getOptimizationPreview,
  isModeledNegativeTrait,
  negativeTraitXpPurchaseCap,
  traitModeledRange,
} from '../domain/lifeModules/finalReview'
import {
  effectivePrimaryTraitTp,
  equipmentLimitsForEquipped,
  getEquipmentFoundationIssues,
  startingCBillsForWealth,
} from '../domain/finalTouches/rules'
import { getEquipmentCatalogItem, parseRawEquipmentRating } from '../domain/equipment/catalog'
import { getPhenotypeDefinition, phenotypeFieldAptitude, phenotypeGrantedTraitPoints } from '../domain/character/phenotypes'
import { CLAN_IDENTITY_ID, isClanBirthOrigin, isClanCasteId, isClanSubAffiliationId, isHomeworldClanId, isInvadingClanId } from '../domain/character/clanIdentity'
import { validateClanSubAffiliationDraft } from '../domain/character/clanSubAffiliation'
import { evaluateHomeworldClanEligibility } from '../domain/character/clanEligibility'
import { clanTraitRestriction, validateCompletedClanStage0 } from '../domain/character/clanStage0Integrity'
import { validateClanPackageHistory } from '../domain/character/clanPackageHistory'

const SAFE_AFFILIATION_CODE = /^[A-Z][A-Z0-9-]*$/
const FORBIDDEN_INVENTORY_RUNTIME_KEYS = [
  'currentPower', 'remainingPower', 'powerState', 'ammo', 'ammunition', 'magazineCount', 'reloadState',
  'armorCondition', 'barCurrent', 'fatigue', 'addiction', 'consciousness', 'healing', 'sensorState',
  'networkState', 'movementState', 'repairJobs', 'remainingUses', 'bar', 'coverage', 'facing',
  'dexRelatedRollModifier', 'protection',
] as const

function issue(
  id: string,
  path: string,
  message: string,
  options: Partial<Pick<ValidationIssue, 'severity' | 'kind' | 'gmOverrideAllowed'>> = {},
): ValidationIssue {
  return {
    id,
    path,
    message,
    severity: options.severity ?? 'error',
    kind: options.kind ?? 'hard-requirement',
    gmOverrideAllowed: options.gmOverrideAllowed ?? false,
  }
}

export type CharacterValidationOptions = {
  clanRecordBoundary?: 'completed' | 'import'
  lifeModuleHistoryAuthority?: (character: CharacterDefinition) => ValidationIssue[]
}

const CATALOG_COUPLED_LIFE_MODULE_ISSUES = new Set([
  'life-modules.module.malformed',
  'life-modules.module.unknown',
  'life-modules.cost.balance',
  'life-modules.choice-requirement.malformed',
  'life-modules.choice-requirement.missing',
  'life-modules.stage-0.affiliation-context.mismatch',
])

export function validateCharacter(character: CharacterDefinition, options: CharacterValidationOptions = {}): ValidationResult {
  const issues: ValidationIssue[] = []

  if (character.clanIdentity) {
    if (character.clanIdentity.id !== CLAN_IDENTITY_ID || character.clanIdentity.support !== 'unsupported' || !character.clanIdentity.source.sourceId) {
      issues.push(issue('clan.identity.invalid', 'clanIdentity', 'Clan identity foundation is malformed.'))
    } else {
      issues.push(issue('clan.identity.unsupported', 'clanIdentity', 'Clan character creation is not enabled in this Public Alpha foundation.', { severity: 'warning', kind: 'availability' }))
    }
  }
  if (character.clanIdentity && character.clanIdentity.id !== CLAN_IDENTITY_ID) issues.push(issue('clan.identity.parent.invalid', 'clanIdentity.id', 'Clan identity must use the canonical Clan parent identity.'))
  if (character.clanSubAffiliationDraft) {
    const draftIssues = validateClanSubAffiliationDraft(character.clanSubAffiliationDraft)
    for (const message of draftIssues) issues.push(issue('clan.sub-affiliation-draft.invalid', 'clanSubAffiliationDraft', message))
    if (!character.clanIdentity || character.clanIdentity.id !== CLAN_IDENTITY_ID || !isHomeworldClanId(character.clanSubAffiliationDraft.clanId)) issues.push(issue('clan.sub-affiliation-draft.identity-required', 'clanSubAffiliationDraft', 'Specific Clan draft requires the canonical Clan affiliation identity.'))
    issues.push(issue('clan.sub-affiliation-draft.unsupported', 'clanSubAffiliationDraft', 'Specific Clan awards remain unapplied and unsupported in this Alpha foundation.', { severity: 'warning', kind: 'availability' }))
    if (character.clanEligibility) {
      const evaluated = evaluateHomeworldClanEligibility(character, character.clanSubAffiliationDraft.clanId)
      if (character.clanEligibility.clanId !== character.clanSubAffiliationDraft.clanId || character.clanEligibility.status !== evaluated.status) issues.push(issue('clan.eligibility.stale', 'clanEligibility', 'Specific Clan eligibility does not match the current draft identity.'))
    }
  }
  for (const message of validateClanPackageHistory(character.clanPackageHistory, character.id)) issues.push(issue('clan.package-history.invalid', 'clanPackageHistory', message))
  for (const record of character.clanPackageHistory ?? []) {
    if (!isInvadingClanId(record.clanId)) continue
    const modules = character.lifeModuleHistory.filter((entry) => entry.moduleId === record.packageId)
    const module = modules[0]
    if (character.clanSubAffiliationId !== record.clanId || character.clanAffiliationPackageId !== 'invading-clan' ||
        !character.lifeModuleHistory.some((entry) => entry.moduleId === 'stage0.clan-package.invading-clan') ||
        modules.length !== 1 || module?.costXp !== 0 || module.source?.page !== 69 ||
        module.source?.sourceId !== record.source?.sourceId || module.source?.ruleId !== record.source?.ruleId ||
        !character.creation.lifeModules?.selectedModuleIds.includes(record.packageId)) {
      issues.push(issue('clan.package-history.invading-ownership', 'clanPackageHistory', 'Invading Clan package history must match the committed identity, parent package, and zero-cost individual Life Module.'))
    }
  }
  if (character.clanCaste) {
    if (!isClanCasteId(character.clanCaste.id) || character.clanCaste.support !== 'unsupported' || !character.clanCaste.source.sourceId) {
      issues.push(issue('clan.caste.invalid', 'clanCaste', 'Clan caste foundation is malformed.'))
    } else {
      issues.push(issue('clan.caste.unsupported', 'clanCaste', 'Clan caste rules and dependent Life Modules are not enabled in this Public Alpha foundation.', { severity: 'warning', kind: 'availability' }))
    }
  }
  if (character.clanCaste && !character.clanIdentity) issues.push(issue('clan.caste.identity-required', 'clanCaste', 'Clan caste requires a Clan identity foundation.', { severity: 'warning', kind: 'prerequisite' }))
  if (character.clanSubAffiliationId !== undefined) {
    if (!isClanSubAffiliationId(character.clanSubAffiliationId)) issues.push(issue('clan.sub-affiliation.invalid', 'clanSubAffiliationId', 'Clan sub-affiliation identity is not a canonical Invading or Homeworld Clan.'))
    if (!character.clanIdentity) issues.push(issue('clan.sub-affiliation.identity-required', 'clanSubAffiliationId', 'Clan sub-affiliation requires a Clan identity foundation.', { severity: 'warning', kind: 'prerequisite' }))
    if (character.clanSubAffiliationDraft && character.clanSubAffiliationDraft.clanId !== character.clanSubAffiliationId) issues.push(issue('clan.sub-affiliation.mismatch', 'clanSubAffiliationId', 'Committed Clan sub-affiliation must match its draft identity.'))
    if (!character.clanPackageHistory?.some(({ clanId }) => clanId === character.clanSubAffiliationId)) {
      issues.push(issue('clan.sub-affiliation.identity-only', 'clanSubAffiliationId', 'This legacy Clan identity lacks committed individual package history.', { severity: 'warning', kind: 'prerequisite' }))
    }
  }
  if (character.clanBirthOrigin) {
    if (!isClanBirthOrigin(character.clanBirthOrigin.id) || character.clanBirthOrigin.support !== 'unsupported' || character.clanBirthOrigin.source.page !== 109) issues.push(issue('clan.birth-origin.invalid', 'clanBirthOrigin', 'Clan birth origin foundation is malformed.'))
    else issues.push(issue('clan.birth-origin.unsupported', 'clanBirthOrigin', 'Trueborn/Freeborn eligibility is not enabled in this Public Alpha foundation.', { severity: 'warning', kind: 'availability' }))
    if (!character.clanIdentity) issues.push(issue('clan.birth-origin.identity-required', 'clanBirthOrigin', 'Clan birth origin requires a Clan identity foundation.', { severity: 'warning', kind: 'prerequisite' }))
  }
  if (character.clanCareerContext && (character.clanCareerContext.support !== 'unsupported' || character.clanCareerContext.source.page !== 84 || !['within-clan', 'left-clan', 'dark-caste'].includes(character.clanCareerContext.departureState))) issues.push(issue('clan.career-context.invalid', 'clanCareerContext', 'Clan career context is malformed.'))
  if (character.clanFieldAptitude) {
    const aptitude = character.clanFieldAptitude
    if (!aptitude.id.startsWith('field-aptitude.') || aptitude.support !== 'supported' || aptitude.source.page !== 121 || !aptitude.phenotypeId || aptitude.associatedFieldIds.length === 0) issues.push(issue('clan.field-aptitude.invalid', 'clanFieldAptitude', 'Clan Field Aptitude foundation is malformed.'))
    else if (character.clanBirthOrigin?.id !== 'trueborn') issues.push(issue('clan.field-aptitude.trueborn-required', 'clanFieldAptitude', 'Clan Field Aptitude is available only to trueborn Clan characters.', { severity: 'warning', kind: 'prerequisite' }))
    else if (aptitude.phenotypeId !== character.phenotypeId) issues.push(issue('clan.field-aptitude.phenotype-mismatch', 'clanFieldAptitude', 'Clan Field Aptitude must match the selected Phenotype.', { severity: 'warning', kind: 'prerequisite' }))
    else {
      const expected = phenotypeFieldAptitude(character.phenotypeId)
      if (!expected || aptitude.id !== expected.id || aptitude.associatedFieldIds.join('\0') !== expected.associatedFieldIds.join('\0')) issues.push(issue('clan.field-aptitude.association-invalid', 'clanFieldAptitude', 'Clan Field Aptitude does not match the source-defined Phenotype association.', { severity: 'warning', kind: 'prerequisite' }))
    }
    if (!character.clanIdentity) issues.push(issue('clan.field-aptitude.identity-required', 'clanFieldAptitude', 'Clan Field Aptitude requires a Clan identity foundation.', { severity: 'warning', kind: 'prerequisite' }))
  }

  for (const message of validateCompletedClanStage0(character, options.clanRecordBoundary)) {
    issues.push(issue('clan.stage-0.integrity', 'lifeModuleHistory', message))
  }
  if (character.clanIdentity?.id === CLAN_IDENTITY_ID || character.affiliations.some(({ affiliationId }) => affiliationId === CLAN_IDENTITY_ID)) {
    for (const [index, trait] of character.traits.entries()) {
      if (!trait.active) continue
      const message = clanTraitRestriction(character, trait.traitId)
      if (message) issues.push(issue('clan.trait.restricted', `traits.${index}`, message))
    }
  }

  validatePhenotypeAndExceptionalAttributes(character, issues)
  validateConditionalPackageDraft(character, issues)

  if (!character.id.trim()) {
    issues.push(issue('character.id.required', 'id', 'Character ID is required.'))
  }
  if (!character.displayName.trim()) {
    issues.push(issue('character.name.required', 'displayName', 'Character name is required.'))
  }
  if (character.creation.rulesSnapshot.sources.length === 0) {
    issues.push(issue('rules.sources.required', 'creation.rulesSnapshot.sources', 'At least one rules source is required.'))
  }

  if (character.creation.method === 'archetype') {
    if (!character.creation.archetype?.archetypeId || !character.creation.archetype.source.sourceId) {
      issues.push(issue('archetype.selection.required', 'creation.archetype', 'A published archetype selection and source are required.'))
    }
    if (
      character.attributes.length === 0 ||
      character.traits.length === 0 ||
      character.skills.length === 0
    ) {
      issues.push(issue('archetype.package.required', 'creation', 'Archetype Attributes, Traits, and Skills are required.'))
    }
  }

  if (character.creation.method === 'point-buy') {
    validatePointBuy(character, issues)
  }
  if (character.creation.method === 'life-modules') {
    validateLifeModules(character, issues)
  } else if (character.creation.lifeModules?.finalReview) {
    issues.push(issue('life-modules.optimization.method.invalid', 'creation.lifeModules.finalReview', 'Life Module final review and Optimization cannot be applied to a non-Life-Modules character.'))
  }

  const identityIds = new Set(character.identities.entries.map((identity) => identity.id))
  const primaryIdentities = character.identities.entries.filter((identity) => identity.kind === 'primary')
  if (primaryIdentities.length !== 1) {
    issues.push(issue('identity.primary.exactly-one', 'identities.entries', 'Exactly one primary identity is required.'))
  }
  if (!identityIds.has(character.identities.primaryIdentityId)) {
    issues.push(issue('identity.primary.reference', 'identities.primaryIdentityId', 'Primary identity reference is invalid.'))
  }

  if (
    character.xp.creation.starting < 0 ||
    character.xp.creation.remaining < 0 ||
    character.xp.creation.allocated < 0 ||
    character.xp.earnedGameplayUnspent < 0
  ) {
    issues.push(issue('xp.nonnegative', 'xp', 'XP pools cannot be negative.'))
  }

  character.traits.forEach((trait, index) => {
    if (trait.identityId && !identityIds.has(trait.identityId)) {
      issues.push(issue('trait.identity.reference', `traits.${index}.identityId`, 'Trait identity reference is invalid.'))
    }
  })

  character.skills.forEach((skill, index) => {
    if (skill.level !== null && (!Number.isInteger(skill.level) || skill.level < 0)) {
      issues.push(issue('skill.level.valid', `skills.${index}.level`, 'Skill level must be null or a non-negative integer.'))
    }
  })

  const provenanceIds = new Set(character.provenance.map((entry) => entry.id))
  if (character.creation.method === 'archetype') {
    validateArchetypeFoundation(character, issues, provenanceIds)
  }
  if (character.creation.method === 'point-buy' && character.creation.pointBuy) {
    if (
      !provenanceIds.has(character.creation.pointBuy.rulesProvenanceId) ||
      !provenanceIds.has(character.creation.pointBuy.costProvenanceId)
    ) {
      issues.push(issue('point-buy.provenance.reference', 'creation.pointBuy', 'Point Buy provenance references are invalid.'))
    }
  }
  const validateAwards = (path: string, awards: Array<{ provenanceId: string }>) => {
    const requiresCreationProvenance = character.creation.method !== 'life-modules' || character.creation.lifeModules !== undefined
    if (requiresCreationProvenance && awards.length === 0) {
      issues.push(issue('creation.provenance.required', path, 'Creation-derived values require source awards.'))
    }
    awards.forEach((award, index) => {
      if (!provenanceIds.has(award.provenanceId)) {
        issues.push(issue('provenance.reference', `${path}.${index}.provenanceId`, 'Source-award provenance reference is invalid.'))
      }
    })
  }

  character.attributes.forEach((entry, index) => validateAwards(`attributes.${index}.sourceAwards`, entry.sourceAwards))
  character.traits.forEach((entry, index) => validateAwards(`traits.${index}.sourceAwards`, entry.sourceAwards))
  character.skills.forEach((entry, index) => validateAwards(`skills.${index}.sourceAwards`, entry.sourceAwards))
  character.inventory.forEach((entry, index) => {
    if (!provenanceIds.has(entry.provenanceId)) {
      issues.push(issue('provenance.reference', `inventory.${index}.provenanceId`, 'Equipment provenance reference is invalid.'))
    }
    if (character.creation.method === 'archetype' && !entry.source?.sourceId) {
      issues.push(issue('archetype.equipment.source.required', `inventory.${index}.source`, 'Archetype equipment requires a source.'))
    }
  })

  validateFinalTouches(character, issues, provenanceIds)

  const governedIssues = options.lifeModuleHistoryAuthority
    ? [...issues.filter((item) => !CATALOG_COUPLED_LIFE_MODULE_ISSUES.has(item.id)), ...options.lifeModuleHistoryAuthority(character)]
    : issues
  return { valid: !governedIssues.some((item) => item.severity === 'error'), issues: governedIssues }
}

function validateConditionalPackageDraft(character: CharacterDefinition, issues: ValidationIssue[]): void {
  const draft = character.creation.lifeModules?.conditionalPackageDraft
  if (!draft) return
  if (draft.packageId === null) {
    if (draft.choiceId !== null || draft.status !== 'not-selected') issues.push(issue('life-modules.package-draft.empty.invalid', 'creation.lifeModules.conditionalPackageDraft', 'An unselected package draft must have no option and status not-selected.'))
    return
  }
  let packageDefinition
  try { packageDefinition = getConditionalLifeModulePackage(draft.packageId) } catch { issues.push(issue('life-modules.package-draft.package.unknown', 'creation.lifeModules.conditionalPackageDraft.packageId', 'Conditional package identity is not supported by the current catalog.')); return }
  const option = packageDefinition.choices.find((entry) => entry.id === draft.choiceId)
  if (!option) { issues.push(issue('life-modules.package-draft.option.invalid', 'creation.lifeModules.conditionalPackageDraft.choiceId', 'Conditional package option is not valid for the selected package.')); return }
  for (const nested of option.nestedChoices ?? []) {
    const selected = draft.nestedSelections[nested.id]
    if (!selected || !nested.validOptionIds.includes(selected)) issues.push(issue('life-modules.package-draft.nested.invalid', `creation.lifeModules.conditionalPackageDraft.nestedSelections.${nested.id}`, 'A required nested package choice is unresolved or invalid.'))
  }
  if (draft.status === 'ready' && (draft.errors.length > 0 || (option.nestedChoices ?? []).some((nested) => !nested.validOptionIds.includes(draft.nestedSelections[nested.id] ?? '')))) issues.push(issue('life-modules.package-draft.status.invalid', 'creation.lifeModules.conditionalPackageDraft.status', 'A package draft cannot be ready while required choices or validation errors remain.'))
}

function validatePhenotypeAndExceptionalAttributes(character: CharacterDefinition, issues: ValidationIssue[]): void {
  const phenotype = getPhenotypeDefinition(character.phenotypeId)
  if (!phenotype) issues.push(issue('character.phenotype.unknown', 'phenotypeId', 'Character phenotype is not in the governed phenotype catalog.'))
  const governedArchetypePhenotype = character.creation.method === 'archetype' && character.creation.archetype?.kind === 'source-backed-preset'
  if (phenotype?.clanOnly && !character.clanIdentity && !governedArchetypePhenotype) issues.push(issue('character.phenotype.clan-eligibility', 'phenotypeId', 'A Clan-only Phenotype requires a Clan identity; Clan creation remains unsupported.'))
  if (character.clanBirthOrigin?.id === 'trueborn' && phenotype?.id === 'phenotype.normal-human') issues.push(issue('character.phenotype.trueborn-required', 'phenotypeId', 'Trueborn Clan characters must select Aerospace, Elemental, or MechWarrior Phenotype.', { severity: 'warning', kind: 'prerequisite' }))
  if (phenotype && !phenotype.clanOnly && phenotype.id !== 'phenotype.normal-human' && character.clanIdentity) issues.push(issue('character.phenotype.invalid-affiliation', 'phenotypeId', 'This Phenotype is not legal for the selected Clan identity.'))
  if (phenotype?.id === 'phenotype.normal-human' && character.clanIdentity && character.traits.some((entry) => entry.traitId === 'trait.phenotype' && entry.parameters.phenotype)) {
    issues.push(issue('character.phenotype.mismatch', 'phenotypeId', 'The Phenotype record must agree with the character Phenotype selection.'))
  }
  const exceptional = character.traits.filter((entry) => entry.traitId === 'trait.exceptional-attribute')
  const seen = new Set<string>()
  for (const entry of exceptional) {
    const attribute = entry.parameters.attribute
    if (typeof attribute !== 'string' || !POINT_BUY_ATTRIBUTE_MAXIMUMS[attribute] || entry.accumulatedXp < 0 || entry.attainedTp !== null && entry.attainedTp !== 2) {
      issues.push(issue('trait.exceptional-attribute.invalid', 'traits', 'Exceptional Attribute requires one valid Attribute target and may be partially funded before reaching +2 TP.'))
      continue
    }
    if (seen.has(attribute)) issues.push(issue('trait.exceptional-attribute.duplicate', 'traits', `Exceptional Attribute may apply only once to ${attribute}.`))
    seen.add(attribute)
  }
}

function validateArchetypeFoundation(
  character: CharacterDefinition,
  issues: ValidationIssue[],
  provenanceIds: Set<string>,
): void {
  const state = character.creation.archetype
  if (!state) return

  let definition
  try {
    definition = getCoreArchetype(state.archetypeId)
  } catch {
    issues.push(issue('archetype.foundation.unknown', 'creation.archetype.archetypeId', 'Archetype foundation ID is not in the Core catalog.'))
    return
  }

  if (state.version !== 2 || state.kind !== 'source-backed-preset' || !Array.isArray(state.adjustmentLedger)) {
    issues.push(issue('archetype.foundation.malformed', 'creation.archetype', 'Archetype foundation metadata or controlled adjustment ledger is malformed.'))
  }
  const expectedCustomizationStatus = state.adjustmentLedger.length === 0 ? 'original-package' : 'controlled-adjustments'
  if (state.customizationStatus !== expectedCustomizationStatus) {
    issues.push(issue('archetype.adjustments.status-mismatch', 'creation.archetype.customizationStatus', 'Archetype customization status must match its adjustment ledger.'))
  }
  if (
    state.displayName !== definition.displayName ||
    !sameCitation(state.source, definition.source)
  ) {
    issues.push(issue('archetype.foundation.source-mismatch', 'creation.archetype', 'Original Archetype name and source provenance must match the selected Core foundation.'))
  }
  const adjustmentKeys = new Set<string>()
  const replacementTargetIds = new Set<string>()
  state.adjustmentLedger.forEach((adjustment, index) => {
    const path = `creation.archetype.adjustmentLedger.${index}`
    const key = `${adjustment.targetType}:${adjustment.targetId}`
    if (adjustmentKeys.has(key)) {
      issues.push(issue('archetype.adjustment.target.duplicate', `${path}.targetId`, 'Only one controlled adjustment may exist for each Archetype target.'))
    }
    adjustmentKeys.add(key)

    if (
      !adjustment.id || !adjustment.targetId || !adjustment.provenanceId || !adjustment.awardId ||
      !adjustment.createdAt || !adjustment.modifiedAt ||
      adjustment.sourceFoundationId !== state.foundationProvenanceId
    ) {
      issues.push(issue('archetype.adjustment.malformed', path, 'Controlled Archetype adjustment identity, provenance, or foundation reference is malformed.'))
    }

    if (adjustment.operation === 'skill-swap') {
      if (!adjustment.sourceSkill || !adjustment.replacementSkill) {
        issues.push(issue('archetype.skill-swap.malformed', path, 'Skill swap must preserve complete source and replacement snapshots.'))
        return
      }
      const source = definition.skills.find((entry) => archetypeSkillTargetId(entry.address) === adjustment.targetId)
      const replacement = findKnownSafeSkillSwapTarget(definition.id, adjustment.targetId, adjustment.replacementSkill.targetId)
      if (!source) {
        issues.push(issue('archetype.skill-swap.source.invalid', `${path}.sourceSkill`, 'Skill swap source must exist in the selected Archetype foundation.'))
      }
      if (!replacement) {
        issues.push(issue('archetype.skill-swap.target.invalid', `${path}.replacementSkill`, 'Skill swap replacement must be an audited, unambiguous target with a valid subskill identity where required.'))
      }
      if (replacementTargetIds.has(adjustment.replacementSkill.targetId)) {
        issues.push(issue('archetype.skill-swap.target.duplicate', `${path}.replacementSkill.targetId`, 'A replacement Skill may be used by only one controlled swap.'))
      }
      replacementTargetIds.add(adjustment.replacementSkill.targetId)
      const sharedSourceXp = source ? standardSkillXpCost(source.level) : undefined
      const sharedReplacementXp = replacement ? standardSkillXpCost(replacement.level) : undefined
      if (sharedSourceXp !== undefined && sharedReplacementXp !== undefined && sharedSourceXp !== sharedReplacementXp) {
        issues.push(issue('archetype.skill-swap.xp-mismatch', path, 'Skill swap source and replacement must have exactly equal shared Point Buy XP values.'))
      }
      if (
        !source || !replacement || !adjustment.sourceSkill.sourceAwardId ||
        adjustment.sourceSkill.targetId !== adjustment.targetId ||
        !sameSkillAddress(adjustment.sourceSkill.address, source.address) ||
        adjustment.sourceSkill.displayName !== source.displayName ||
        adjustment.sourceSkill.level !== source.level || adjustment.sourceSkill.xp !== source.xp ||
        adjustment.replacementSkill.targetId !== replacement.targetId ||
        !sameSkillAddress(adjustment.replacementSkill.address, replacement.address) ||
        adjustment.replacementSkill.displayName !== replacement.displayName ||
        adjustment.replacementSkill.level !== replacement.level || adjustment.replacementSkill.xp !== replacement.xp ||
        adjustment.replacementSkill.catalogArchetypeId !== replacement.catalogArchetypeId ||
        !sameCitation(adjustment.replacementSkill.catalogSource, replacement.catalogSource) ||
        adjustment.beforeValue !== source.level || adjustment.afterValue !== replacement.level ||
        adjustment.beforeXp !== sharedSourceXp || adjustment.afterXp !== sharedReplacementXp ||
        adjustment.xpDelta !== 0
      ) {
        issues.push(issue('archetype.skill-swap.malformed', path, 'Skill swap snapshots, source award, audited target provenance, or shared XP accounting are malformed.'))
      }
    } else {
      let beforeValue: number | undefined
      let beforeXp: number | undefined
      let afterXp: number | undefined
      if (adjustment.targetType === 'attribute') {
      const source = definition.attributes.find((entry) => entry.attributeId === adjustment.targetId)
      beforeValue = source?.purchasedLevel
      if (source) beforeXp = standardAttributeXpCost(source.purchasedLevel)
      if (Number.isInteger(adjustment.afterValue) && adjustment.afterValue >= 1 && adjustment.afterValue <= 10) {
        afterXp = standardAttributeXpCost(adjustment.afterValue)
      }
      } else {
        const source = definition.skills.find((entry) => archetypeSkillTargetId(entry.address) === adjustment.targetId)
        beforeValue = source?.level
        if (source) beforeXp = standardSkillXpCost(source.level)
        if (Number.isInteger(adjustment.afterValue) && adjustment.afterValue >= 0 && adjustment.afterValue <= 10) {
          afterXp = standardSkillXpCost(adjustment.afterValue)
        }
      }
      const expectedOperation = adjustment.afterValue > adjustment.beforeValue ? 'increase' : 'decrease'
      if (
        beforeValue === undefined || beforeXp === undefined || afterXp === undefined ||
        adjustment.beforeValue !== beforeValue || adjustment.beforeXp !== beforeXp ||
        adjustment.afterValue === adjustment.beforeValue || adjustment.afterXp !== afterXp ||
        adjustment.xpDelta !== afterXp - beforeXp || adjustment.operation !== expectedOperation
      ) {
        issues.push(issue('archetype.adjustment.malformed', path, 'Controlled Archetype adjustment values, Point Buy XP delta, or operation are malformed.'))
      }
    }
    const provenance = character.provenance.find((entry) => entry.id === adjustment.provenanceId)
    if (!provenanceIds.has(adjustment.provenanceId) || provenance?.kind !== 'player-choice' || !sameCitation(provenance.source, state.source)) {
      issues.push(issue('archetype.adjustment.provenance-reference', `${path}.provenanceId`, 'Controlled Archetype adjustment provenance is invalid.'))
    }
  })

  const originalAllocationsMatch =
    character.attributes.length === definition.attributes.length &&
    character.attributes.every((entry, index) => {
      const original = definition.attributes[index]
      const adjustment = state.adjustmentLedger.find((candidate) => candidate.targetType === 'attribute' && candidate.targetId === original.attributeId)
      const adjustmentAward = adjustment
        ? entry.sourceAwards.find((award) => award.id === adjustment.awardId && award.provenanceId === adjustment.provenanceId && award.xp === adjustment.xpDelta)
        : undefined
      const sourceAward = entry.sourceAwards.some((award) => award.provenanceId === state.foundationProvenanceId && award.xp === original.xp)
      return entry.attributeId === original.attributeId &&
        entry.purchasedLevel === (adjustment?.afterValue ?? original.purchasedLevel) &&
        entry.phenotypeModifier === original.phenotypeModifier &&
        entry.accumulatedXp === original.xp + (adjustment?.xpDelta ?? 0) &&
        sourceAward && Boolean(adjustment ? adjustmentAward : true)
    }) &&
    character.traits.length === definition.traits.length &&
    character.traits.every((entry, index) => {
      const original = definition.traits[index]
      return entry.traitId === original.traitId && entry.accumulatedXp === original.xp &&
        entry.attainedTp === original.tp &&
        entry.sourceAwards.some((award) => award.provenanceId === state.foundationProvenanceId && award.xp === original.xp)
    }) &&
    character.skills.length === definition.skills.length &&
    character.skills.every((entry, index) => {
      const original = definition.skills[index]
      const targetId = archetypeSkillTargetId(original.address)
      const adjustment = state.adjustmentLedger.find((candidate) => candidate.targetType === 'skill' && candidate.targetId === targetId)
      if (adjustment?.operation === 'skill-swap') {
        const replacement = adjustment.replacementSkill
        if (!replacement) return false
        const adjustmentAward = entry.sourceAwards.length === 1 && entry.sourceAwards.some((award) => (
          award.id === adjustment.awardId &&
          award.provenanceId === adjustment.provenanceId &&
          award.xp === replacement.xp
        ))
        return sameSkillAddress(entry.address, replacement.address) &&
          entry.displayName === replacement.displayName &&
          entry.level === replacement.level &&
          entry.accumulatedXp === replacement.xp &&
          entry.specialty === undefined && adjustmentAward
      }
      const adjustmentAward = adjustment
        ? entry.sourceAwards.find((award) => award.id === adjustment.awardId && award.provenanceId === adjustment.provenanceId && award.xp === adjustment.xpDelta)
        : undefined
      const sourceAward = entry.sourceAwards.some((award) => award.provenanceId === state.foundationProvenanceId && award.xp === original.xp)
      return sameSkillAddress(entry.address, original.address) &&
        entry.level === (adjustment?.afterValue ?? original.level) &&
        entry.accumulatedXp === original.xp + (adjustment?.xpDelta ?? 0) &&
        sourceAward && Boolean(adjustment ? adjustmentAward : true)
    })
  if (!originalAllocationsMatch) {
    issues.push(issue('archetype.foundation.package-allocation-mismatch', 'creation.archetype', 'The character ledgers must equal the original source-backed Archetype package plus its recorded controlled adjustments.'))
  }
  const foundationProvenance = character.provenance.find((entry) => entry.id === state.foundationProvenanceId)
  if (
    !state.foundationProvenanceId ||
    !provenanceIds.has(state.foundationProvenanceId) ||
    foundationProvenance?.kind !== 'published' ||
    !sameCitation(foundationProvenance.source, state.source)
  ) {
    issues.push(issue('archetype.foundation.provenance-reference', 'creation.archetype.foundationProvenanceId', 'Archetype foundation provenance reference is invalid.'))
  }

  const evaluation = evaluateSharedXpAccounting(character)
  const accounting = state.accounting
  if (
    !accounting ||
    accounting.model !== 'shared-point-buy' ||
    !sameCitation(accounting.costTableSource, XP_COST_TABLE_SOURCE) ||
    accounting.publishedXpTotal !== definition.publishedXpTotal ||
    accounting.evaluatedAllocation.attributeXp !== evaluation.attributeXp ||
    accounting.evaluatedAllocation.traitXp !== evaluation.traitXp ||
    accounting.evaluatedAllocation.skillXp !== evaluation.skillXp ||
    accounting.evaluatedAllocation.totalXp !== evaluation.totalXp ||
    accounting.differenceFromPublishedXp !== evaluation.totalXp - definition.publishedXpTotal ||
    character.xp.creation.starting !== definition.publishedXpTotal ||
    character.xp.creation.allocated !== evaluation.totalXp
  ) {
    issues.push(issue('archetype.foundation.accounting-mismatch', 'creation.archetype.accounting', 'Archetype allocations must retain a current shared Point Buy accounting evaluation without changing the published package total.'))
  }
  const netAdjustmentXp = calculateArchetypeAdjustmentNetXp(character)
  if (netAdjustmentXp !== 0) {
    issues.push(issue('archetype.adjustments.unbalanced', 'creation.archetype.adjustmentLedger', `Controlled Archetype adjustments must balance to 0 XP; current net is ${netAdjustmentXp > 0 ? '+' : ''}${netAdjustmentXp} XP.`))
  }
  const expectedStatus = netAdjustmentXp === 0 ? 'ready-for-final-validation' : 'draft'
  if (character.creation.status !== expectedStatus) {
    issues.push(issue('archetype.adjustments.progression-state', 'creation.status', 'Unbalanced Archetype adjustments must remain a draft; balanced foundations may proceed to final validation.'))
  }
}

function sameSkillAddress(
  left: { skillId: string; parameter?: { kind: string; value: string } } | undefined,
  right: { skillId: string; parameter?: { kind: string; value: string } } | undefined,
): boolean {
  return Boolean(left && right && left.skillId === right.skillId &&
    left.parameter?.kind === right.parameter?.kind &&
    left.parameter?.value === right.parameter?.value)
}

function sameCitation(
  left: { sourceId: string; edition: string; errataVersion?: string; page?: number; ruleId?: string } | undefined,
  right: { sourceId: string; edition: string; errataVersion?: string; page?: number; ruleId?: string } | undefined,
): boolean {
  return Boolean(left && right && left.sourceId === right.sourceId && left.edition === right.edition && left.errataVersion === right.errataVersion && left.page === right.page && left.ruleId === right.ruleId)
}

function validateFinalTouches(character: CharacterDefinition, issues: ValidationIssue[], provenanceIds: Set<string>): void {
  const state = character.creation.finalTouches
  const hasFinalTouchesInventory = character.inventory.some((entry) => entry.entryKind === 'manual' || entry.entryKind === 'catalog')
  if (!state) {
    const lifeModuleSetupDescription = character.creation.method === 'life-modules'
    if ((!lifeModuleSetupDescription && character.personalDescription) || hasFinalTouchesInventory) issues.push(issue('final-touches.state.required', 'creation.finalTouches', 'Final Touches state is required for descriptive or equipment-draft data.'))
    return
  }
  const lifeModules = character.creation.lifeModules
  if (character.creation.method === 'life-modules' && (lifeModules?.phase !== 'ready-for-final-touches' || lifeModules.finalReview?.readiness !== 'ready-for-final-touches')) {
    issues.push(issue('final-touches.sequence.invalid', 'creation.finalTouches', 'Final Touches cannot begin before the Life Modules character passes final review.'))
  }
  const wealthTp = effectivePrimaryTraitTp(character, 'trait.wealth')
  const equippedTp = effectivePrimaryTraitTp(character, 'trait.equipped')
  let startingCBills: number | null = null
  let limits: ReturnType<typeof equipmentLimitsForEquipped> | null = null
  try { startingCBills = startingCBillsForWealth(wealthTp) } catch { /* reported as malformed below */ }
  try { limits = equipmentLimitsForEquipped(equippedTp) } catch { /* reported as malformed below */ }
  if (
    state.version !== 1 || !state.enteredAt || state.startingCBillSource !== 'wealth-trait' ||
    !Number.isInteger(state.startingCBillTotal) || state.startingCBillTotal < 0 ||
    !Number.isInteger(state.spentCBillTotal) || state.spentCBillTotal < 0 ||
    !Number.isInteger(state.remainingCBillTotal) ||
    state.wealthTpUsed !== wealthTp || state.equippedTpUsed !== equippedTp ||
    state.startingCBillTotal !== startingCBills ||
    !limits || state.maxTechRating !== limits.tech || state.maxAvailabilityRating !== limits.availability || state.maxLegalityRating !== limits.legality ||
    !['equipment-draft', 'ready-for-equipment-review'].includes(state.equipmentReviewState) ||
    !provenanceIds.has(state.provenanceId)
  ) issues.push(issue('final-touches.state.malformed', 'creation.finalTouches', 'Final Touches funds, Trait-derived limits, review state, or provenance are malformed.'))

  const optionalRule = character.creation.rulesSnapshot.optionalRules.find((entry) => entry.ruleId === 'core.optional-issued-gear')
  if (!optionalRule || optionalRule.enabled !== state.issuedGearEnabled) issues.push(issue('final-touches.issued-gear.snapshot', 'creation.rulesSnapshot.optionalRules', 'Issued Gear state must be preserved in the character rules snapshot.'))
  const accessProfile = state.equipmentAccessProfile
  if (accessProfile) {
    if (!['inner-sphere', 'periphery', 'clan'].includes(accessProfile.affiliationCategory)) issues.push(issue('final-touches.affiliation-category.invalid', 'creation.finalTouches.equipmentAccessProfile.affiliationCategory', 'Equipment affiliation category must be Inner Sphere, Periphery, or Clan.'))
    if (accessProfile.enabled && !accessProfile.nativeAffiliationCode.trim()) issues.push(issue('final-touches.native-affiliation.required', 'creation.finalTouches.equipmentAccessProfile.nativeAffiliationCode', 'Native affiliation code is required while affiliation-based equipment adjustment is enabled.'))
  }

  const description = character.personalDescription
  if (!description || typeof description.physicalDescription !== 'string' || typeof description.backgroundNotes !== 'string' || typeof description.homeworld !== 'string') {
    issues.push(issue('final-touches.description.malformed', 'personalDescription', 'Final Touches requires a durable personal-description record.'))
  } else {
    if (description.heightCm !== undefined && (!Number.isFinite(description.heightCm) || description.heightCm <= 0)) issues.push(issue('final-touches.height.invalid', 'personalDescription.heightCm', 'Height must be a positive metric value.'))
    if (description.weightKg !== undefined && (!Number.isFinite(description.weightKg) || description.weightKg <= 0)) issues.push(issue('final-touches.weight.invalid', 'personalDescription.weightKg', 'Weight must be a positive metric value.'))
  }

  for (const equipmentIssue of getEquipmentFoundationIssues(character)) {
    issues.push(issue(equipmentIssue.id, equipmentIssue.itemId ? `inventory.${equipmentIssue.itemId}` : 'creation.finalTouches', equipmentIssue.message))
  }
  character.inventory.forEach((entry, index) => {
    if (!['manual', 'catalog', 'published-package'].includes(entry.entryKind ?? '') || !entry.source?.sourceId || !entry.id || !provenanceIds.has(entry.provenanceId)) {
      issues.push(issue('final-touches.inventory.provenance', `inventory.${index}`, 'Final Touches inventory requires a supported entry kind, source, stable ID, and valid provenance.'))
    }
    if (entry.affiliationCode !== undefined && (!entry.affiliationCode || !SAFE_AFFILIATION_CODE.test(entry.affiliationCode))) {
      issues.push(issue('inventory.affiliation-code.invalid', `inventory.${index}.affiliationCode`, 'Inventory affiliation codes must be uppercase, non-empty, and safe to preserve as raw codes.'))
    }
    const runtimeKeys = FORBIDDEN_INVENTORY_RUNTIME_KEYS.filter((key) => Object.prototype.hasOwnProperty.call(entry, key))
    if (runtimeKeys.length > 0) issues.push(issue('inventory.runtime-state.unsupported', `inventory.${index}`, `Equipment metadata must not create runtime item state (${runtimeKeys.join(', ')}).`))
    if (entry.entryKind === 'manual' && (entry.catalogItemId !== undefined || entry.catalogSnapshot !== undefined)) {
      issues.push(issue('inventory.manual.catalog-data', `inventory.${index}`, 'Manual inventory entries must remain non-catalog records without a catalog ID or catalog snapshot.'))
    }
    if (entry.entryKind === 'catalog') {
      try {
        getEquipmentCatalogItem(entry.catalogItemId ?? '')
      } catch {
        issues.push(issue('final-touches.inventory.catalog-id', `inventory.${index}.catalogItemId`, 'Catalog inventory requires a known stable catalog item ID.'))
      }
      const snapshot = entry.catalogSnapshot
      if (!snapshot?.sourceKey || !Array.isArray(snapshot.categoryPath) || snapshot.categoryPath.length === 0 || !['audited-core', 'example-backed'].includes(snapshot.sourceStatus) || !snapshot.metadata || typeof snapshot.metadata !== 'object' || Array.isArray(snapshot.metadata)) {
        issues.push(issue('final-touches.inventory.catalog-snapshot', `inventory.${index}.catalogSnapshot`, 'Catalog inventory requires a durable category, source-status, metadata, and source-key snapshot.'))
      }
      if (snapshot?.snapshotVersion !== undefined && snapshot.snapshotVersion !== 2) {
        issues.push(issue('inventory.catalog-snapshot.version', `inventory.${index}.catalogSnapshot.snapshotVersion`, 'Catalog snapshot version is unsupported.'))
      }
      if (snapshot?.snapshotVersion === 2 && (
        snapshot.displayName !== entry.displayName ||
        snapshot.costCBills !== entry.costPerItemCBills ||
        snapshot.affiliationCode !== (entry.affiliationCode ?? null) ||
        !Array.isArray(snapshot.notes) || JSON.stringify(snapshot.notes) !== JSON.stringify(entry.notes ?? []) ||
        snapshot.sourceKey !== entry.source?.ruleId
      )) {
        issues.push(issue('inventory.catalog-snapshot.durable-metadata', `inventory.${index}.catalogSnapshot`, 'Current catalog purchases require a complete and internally consistent purchase-time name, cost, affiliation, notes, and source snapshot.'))
      }
      if (snapshot?.rawRatingStatus === 'preserved' && !snapshot.rawEquipmentRating) {
        issues.push(issue('inventory.raw-rating.missing', `inventory.${index}.catalogSnapshot.rawEquipmentRating`, 'Catalog snapshot marks the raw rating preserved but does not contain it.'))
      }
      if (snapshot?.rawRatingStatus === 'not-supplied-in-audit' && snapshot.rawEquipmentRating) {
        issues.push(issue('inventory.raw-rating.status-mismatch', `inventory.${index}.catalogSnapshot.rawRatingStatus`, 'Catalog snapshot raw-rating status conflicts with its preserved printed rating.'))
      }
      if (snapshot?.rawEquipmentRating) {
        const parsed = parseRawEquipmentRating(snapshot.rawEquipmentRating)
        const normalized = snapshot.normalizedEquipmentRating
        if (!parsed) issues.push(issue('inventory.raw-rating.malformed', `inventory.${index}.catalogSnapshot.rawEquipmentRating`, 'Catalog purchase has a malformed raw printed equipment rating.'))
        else if (!normalized || normalized.tech !== parsed.tech || normalized.legality !== parsed.legality || !normalized.availability || !parsed.availabilityCodes.includes(normalized.availability)) {
          issues.push(issue('inventory.normalized-rating.mismatch', `inventory.${index}.catalogSnapshot.normalizedEquipmentRating`, 'Catalog purchase normalized ratings do not reconcile with the preserved raw printed rating.'))
        }
        if (parsed && (!Array.isArray(snapshot.rawAvailabilityCodes) || snapshot.rawAvailabilityCodes.length !== 3 || snapshot.rawAvailabilityCodes.some((value, tripletIndex) => value !== parsed.availabilityCodes[tripletIndex]))) {
          issues.push(issue('inventory.raw-rating.triplet-mismatch', `inventory.${index}.catalogSnapshot.rawAvailabilityCodes`, 'Stored raw Availability triplet does not match the printed rating.'))
        }
        if (normalized && JSON.stringify(normalized) !== JSON.stringify(entry.equipmentRating)) issues.push(issue('inventory.normalized-rating.snapshot-mismatch', `inventory.${index}.equipmentRating`, 'Inventory effective base ratings do not match the purchase-time normalized rating snapshot.'))
      }
    }
  })
  if (state.equipmentReviewState === 'ready-for-equipment-review' && getEquipmentFoundationIssues(character).length > 0) {
    issues.push(issue('final-touches.review-state.invalid', 'creation.finalTouches.equipmentReviewState', 'An equipment draft with validation errors cannot be ready for equipment review.'))
  }
  issues.push(issue('final-touches.scope.alpha', 'creation.finalTouches', 'Equipment remains an Alpha draft with an 84-item audited catalog and manual fallback; active item effects, the full catalog, PDF export, true finalization, and ready-for-play status are unsupported.', { severity: 'information', kind: 'availability' }))
}

function validateLifeModules(character: CharacterDefinition, issues: ValidationIssue[]): void {
  const state = character.creation.lifeModules
  if (!state?.source.sourceId) {
    const isUninitializedFoundation = character.lifeModuleHistory.length === 0 && character.xp.creation.starting === 0
    if (!isUninitializedFoundation) {
      issues.push(issue('life-modules.state.required', 'creation.lifeModules', 'Life Module creation state and source are required.'))
    }
    return
  }
  const { starting, spent, remaining } = state.moduleXp
  if (!Array.isArray(state.selectedSkillFields)) {
    issues.push(issue('life-modules.skill-fields.state.malformed', 'creation.lifeModules.selectedSkillFields', 'Durable Skill Field records are required.'))
    return
  }
  if (state.masterSkillFieldGoalId) {
    try { getMasterSkillFieldGoal(state.masterSkillFieldGoalId) }
    catch { issues.push(issue('life-modules.skill-field-goal.unknown', 'creation.lifeModules.masterSkillFieldGoalId', 'Master Skill Field goal must reference a supported source-backed Field.')) }
  }
  if (!Number.isInteger(starting) || starting <= 0 || !Number.isInteger(spent) || spent < 0 || !Number.isInteger(remaining) || remaining < 0) {
    issues.push(issue('life-modules.xp.valid', 'creation.lifeModules.moduleXp', 'Life Module XP values must be non-negative whole numbers with a positive starting pool.'))
  }
  const expectedCreationRemaining = state.finalReview?.allocationPool.remaining ?? remaining
  if (remaining !== starting - spent || character.xp.creation.remaining !== expectedCreationRemaining) {
    issues.push(issue('life-modules.xp.balance', 'creation.lifeModules.moduleXp', 'Life Module spending and remaining XP do not reconcile.'))
  }
  const selectedIds = new Set<string>()
  const provenanceIds = new Set(character.provenance.map((entry) => entry.id))
  let calculatedCost = 0
  for (const [index, entry] of character.lifeModuleHistory.entries()) {
    if (entry.moduleId.startsWith('stage0.clan-package.') || entry.moduleId.startsWith('stage0.clan-sub-affiliation.')) {
      selectedIds.add(entry.moduleId)
      calculatedCost += entry.costXp
      if (entry.stage !== 0 || entry.chronologyYears !== 0 || !entry.source.sourceId) issues.push(issue('life-modules.clan-package.malformed', `lifeModuleHistory.${index}`, 'Internal Clan package history is malformed.'))
      if (entry.provenanceIds.length === 0 || entry.provenanceIds.some((id) => !provenanceIds.has(id))) issues.push(issue('life-modules.module.provenance', `lifeModuleHistory.${index}.provenanceIds`, 'Selected Life Modules require valid provenance references.'))
      continue
    }
    if (selectedIds.has(entry.moduleId) && getLifeModule(entry.moduleId).repeatPolicy?.sameModuleRepeat !== 'allowed') issues.push(issue('life-modules.module.duplicate', `lifeModuleHistory.${index}.moduleId`, 'This Life Module cannot be selected more than once.'))
    selectedIds.add(entry.moduleId)
    try {
      const definition = getLifeModule(entry.moduleId)
      const selectedFieldCost = state.selectedSkillFields.filter((grant) => grant.schoolModuleId === entry.moduleId).reduce((total, grant) => total + grant.purchaseCostXp, 0)
      const expectedCost = definition.skillFieldSelection ? definition.costXp + selectedFieldCost : definition.costXp
      calculatedCost += expectedCost
      if (
        entry.costXp !== expectedCost ||
        (entry.stage !== definition.stage && !(entry.moduleId === 'stage4.civilian-job' && entry.stage === 2 && entry.sourceRelationId === 'relation.capellan.stage-2-civilian-job-substitution')) ||
        !entry.source.sourceId ||
        (definition.chronologyYears !== undefined && entry.chronologyYears !== definition.chronologyYears) ||
        JSON.stringify(entry.repeatPolicy ?? null) !== JSON.stringify(definition.repeatPolicy ?? null) ||
        (definition.skillFieldSelection && (entry.baseCostXp !== definition.costXp || entry.fieldCostXp !== selectedFieldCost))
      ) {
        issues.push(issue('life-modules.module.malformed', `lifeModuleHistory.${index}`, 'Life Module history does not match its catalog definition.'))
      }
    } catch (error) {
      issues.push(issue('life-modules.module.unknown', `lifeModuleHistory.${index}.moduleId`, error instanceof Error ? error.message : 'Unknown Life Module.'))
    }
    if (entry.provenanceIds.length === 0 || entry.provenanceIds.some((id) => !provenanceIds.has(id))) {
      issues.push(issue('life-modules.module.provenance', `lifeModuleHistory.${index}.provenanceIds`, 'Selected Life Modules require valid provenance references.'))
    }
  }
  if (calculatedCost !== spent) issues.push(issue('life-modules.cost.balance', 'creation.lifeModules.moduleXp.spent', 'Selected module costs do not match recorded Life Module spending.'))
  if (state.selectedModuleIds.length !== character.lifeModuleHistory.length || state.selectedModuleIds.some((id) => !selectedIds.has(id))) {
    issues.push(issue('life-modules.selection.balance', 'creation.lifeModules.selectedModuleIds', 'Selected module state does not match module history.'))
  }
  const hasUniversal = selectedIds.has('stage0.universal-fixed-xp')
  const orderModuleIds = new Set([COMSTAR_ORDER_ID, WORD_OF_BLAKE_ORDER_ID])
  const affiliationModuleIds = character.lifeModuleHistory
    .filter((entry) => entry.stage === 0 && entry.moduleId !== 'stage0.universal-fixed-xp' && !orderModuleIds.has(entry.moduleId) && !entry.moduleId.startsWith('stage0.clan-package.') && !entry.moduleId.startsWith('stage0.clan-sub-affiliation.'))
    .map((entry) => entry.moduleId)
  const hasAffiliation = affiliationModuleIds.length === 1
  const clanParent = character.clanAffiliationPackageId
  const hasClanAffiliation = clanParent !== undefined && selectedIds.has(`stage0.clan-package.${clanParent}`)
    && character.clanPackageHistory?.some(({ clanId, packageId }) =>
      clanId === character.clanSubAffiliationId && selectedIds.has(packageId))
  const universalAffiliationResolution = state.resolvedAwards?.find((entry) => entry.moduleId === 'stage0.universal-fixed-xp' && entry.awardId === 'universal.language.affiliation')
  const universalAffiliationPending = state.pendingAwards?.some((entry) => entry.moduleId === 'stage0.universal-fixed-xp' && entry.awardId === 'universal.language.affiliation')
  const stage1Count = character.lifeModuleHistory.filter((entry) => entry.stage === 1).length
  const stage2Count = character.lifeModuleHistory.filter((entry) => entry.stage === 2).length
  const stage3Entries = character.lifeModuleHistory.filter((entry) => entry.stage === 3)
  const stage3Count = stage3Entries.length
  const stage4Entries = character.lifeModuleHistory.filter((entry) => entry.stage === 4)
  const stage4Count = stage4Entries.length
  if (!hasUniversal) issues.push(issue('life-modules.universal.outstanding', 'lifeModuleHistory', 'The universal Stage 0 package is still required.', { severity: 'warning' }))
  if (!hasAffiliation && !hasClanAffiliation) issues.push(issue('life-modules.affiliation.outstanding', 'lifeModuleHistory', 'A Stage 0 affiliation is still required.', { severity: 'warning' }))
  if (hasUniversal && !universalAffiliationPending && state.awardResolutionVersion === 1 && (
    !state.stage0AffiliationContext ||
    resolveLifeModuleAffiliationContext(state.stage0AffiliationContext).support !== 'supported' ||
    !state.affiliationLanguage ||
    universalAffiliationResolution?.destination.parameter?.value !== state.affiliationLanguage
  )) {
    issues.push(issue('life-modules.stage-0.affiliation-context.required', 'creation.lifeModules.stage0AffiliationContext', 'Stage 0 Universal requires an explicit affiliation context and matching affiliation-language resolution.'))
  }
  if (hasAffiliation && state.stage0AffiliationContext !== affiliationModuleIds[0]) {
    issues.push(issue('life-modules.stage-0.affiliation-context.mismatch', 'creation.lifeModules.stage0AffiliationContext', 'The selected Stage 0 affiliation must match the explicit Universal affiliation context.'))
  }
  const selectedOrderModules = character.lifeModuleHistory.filter((entry) => orderModuleIds.has(entry.moduleId))
  const expectedOrderModule = state.orderAffiliation === 'comstar'
    ? COMSTAR_ORDER_ID
    : state.orderAffiliation === 'word-of-blake'
      ? WORD_OF_BLAKE_ORDER_ID
      : undefined
  if (selectedOrderModules.length > 1 || (expectedOrderModule && selectedOrderModules[0]?.moduleId !== expectedOrderModule) || (!expectedOrderModule && selectedOrderModules.length > 0)) {
    issues.push(issue('life-modules.stage-0.order-affiliation.mismatch', 'creation.lifeModules.orderAffiliation', 'ComStar/Word of Blake state must match the committed order affiliation package.'))
  }
  if (state.orderAffiliation) {
    const expectedAffiliationId = ORDER_AFFILIATION_IDS[state.orderAffiliation]
    if (!character.affiliations.some((entry) => entry.role === 'order' && entry.affiliationId === expectedAffiliationId)) {
      issues.push(issue('life-modules.stage-0.order-affiliation.record', 'affiliations', 'The committed order affiliation record is missing or does not match the selected package.'))
    }
    if (!state.orderNearestStateContext || !state.orderSecondaryLanguage || !state.orderTechnicianSubskill) {
      issues.push(issue('life-modules.stage-0.order-affiliation.choices', 'creation.lifeModules', 'Committed ComStar/Word of Blake state requires resolved nearest-state, language, and Technician choices.'))
    }
    if (character.traits.some((entry) => entry.active && (entry.traitId === 'trait.extra-income' || entry.traitId === 'trait.property'))) {
      issues.push(issue('life-modules.stage-0.order-affiliation.restriction', 'traits', 'ComStar/Word of Blake characters cannot have Extra Income or Property.'))
    }
  }
  if (stage1Count !== 1) issues.push(issue('life-modules.stage-1.outstanding', 'lifeModuleHistory', 'Exactly one Stage 1 module is required.', { severity: stage1Count === 0 ? 'warning' : 'error' }))
  if (stage2Count > 1) issues.push(issue('life-modules.stage-2.multiple', 'lifeModuleHistory', 'No more than one Stage 2 module may be selected.'))
  if (state.currentStage === 2 && stage2Count === 0 && state.phase !== 'stage-2-selection') issues.push(issue('life-modules.stage-2.outstanding', 'lifeModuleHistory', 'Stage 2 has not been selected for this continuation.', { severity: 'warning' }))
  if (character.lifeModuleHistory.some((entry) => entry.moduleId === 'stage2.military-school' || (entry.moduleId === 'stage4.civilian-job' && entry.stage === 2))) {
    const eligibility = capellanCitizenshipEligibility(character, 2, 'stage2.military-school')
    if (!eligibility.eligible && character.lifeModuleHistory.some((entry) => entry.moduleId === 'stage2.military-school')) issues.push(issue('restriction.scope.capellan-stage-2-military', 'lifeModuleHistory', eligibility.reason!))
  }
  if (stage3Entries.length > 0) {
    const eligibility = capellanCitizenshipEligibility(character, 3, stage3Entries[0].moduleId)
    if (!eligibility.eligible) issues.push(issue('restriction.scope.capellan-stage-3', 'lifeModuleHistory', eligibility.reason!))
  }
  const governedStage3Families = stage3Entries.flatMap((entry) => {
    const school = stage3SchoolClassification(entry.moduleId)
    return school?.classification === 'general' ? [school.family] : []
  })
  if (governedStage3Families.length !== usedStage3SchoolFamilies(stage3Entries.map((entry) => entry.moduleId)).size) {
    issues.push(issue('life-modules.stage-3.family-reused', 'lifeModuleHistory', 'Stage 3 schooling may not reuse a Civilian, Intelligence/Police, or Military general school family.'))
  }
  stage3Entries.forEach((entry, index) => {
    if (stage3SchoolClassification(entry.moduleId)?.classification !== 'secondary') return
    const priorEntries = stage3Entries.slice(0, index)
    const priorIds = new Set(priorEntries.map((prior) => prior.moduleId))
    const eligibility = stage3SchoolEligibility(priorEntries.map((prior) => prior.moduleId), entry.moduleId, {
      completedFieldCategories: state.selectedSkillFields.filter((grant) => priorIds.has(grant.schoolModuleId)).map((grant) => grant.category),
    })
    if (!eligibility.eligible) issues.push(issue('life-modules.stage-3.secondary.ineligible', `lifeModuleHistory.${index}`, eligibility.reason ?? 'Secondary Stage 3 school eligibility is not satisfied.'))
  })
  if (state.currentStage === 3 && stage3Count === 0) issues.push(issue('life-modules.stage-3.outstanding', 'lifeModuleHistory', 'A Stage 3 school has not yet been selected for this continuation.', { severity: 'warning' }))
  validateSkillFieldGrants(character, issues, provenanceIds)
  const unsupportedRepeat = stage4Entries.find((entry, index) => stage4Entries.slice(0, index).some((prior) => prior.moduleId === entry.moduleId) && getLifeModule(entry.moduleId).repeatPolicy?.sameModuleRepeat !== 'allowed')
  if (unsupportedRepeat) {
    issues.push(issue('life-modules.stage-4.multiple', 'lifeModuleHistory', `${unsupportedRepeat.displayName} cannot be selected more than once.`))
    issues.push(issue('life-modules.stage-4.repeat.unsupported', 'lifeModuleHistory', `${unsupportedRepeat.displayName} does not support repeated acquisition.`))
  }
  if (state.currentStage === 4 && stage4Count === 0 && state.phase !== 'stage-4-selection') issues.push(issue('life-modules.stage-4.outstanding', 'lifeModuleHistory', 'A Stage 4 module has not yet been selected for this continuation.', { severity: 'warning' }))
  validateStage4(character, issues, provenanceIds, stage4Entries)
  validateFinalReview(character, issues, stage4Count)
  if (!Array.isArray(state.pendingAwards) || !Array.isArray(state.resolvedAwards) || !Array.isArray(state.choiceGrantRequirements)) {
    issues.push(issue('life-modules.award-state.malformed', 'creation.lifeModules', 'Pending and resolved Life Module award collections are required.'))
    return
  }
  state.pendingAwards.forEach((award, index) => {
    if (award.skillFieldPrerequisiteChoice) {
      let field
      try { field = getSkillField(award.skillFieldPrerequisiteChoice.fieldId) } catch { /* malformed below */ }
      const prerequisite = field?.relatedSkillPrerequisite
      const grant = state.selectedSkillFields.find((entry) => entry.schoolModuleId === award.moduleId && entry.fieldId === award.skillFieldPrerequisiteChoice?.fieldId)
      if (
        !selectedIds.has(award.moduleId) || !grant || !prerequisite || prerequisite.id !== award.skillFieldPrerequisiteChoice.prerequisiteId ||
        award.kind !== 'related-skill-prerequisite' || award.xpPerGrant !== 0 || award.remainingGrants !== 1 ||
        award.allocationMode !== 'fixed-grants' || award.allowedTargetTypes.length !== 1 || award.allowedTargetTypes[0] !== 'skill' ||
        !Array.isArray(award.skillFieldPrerequisiteChoice.eligibleSkillKeys) || !award.source.sourceId
      ) issues.push(issue('life-modules.pending-field-prerequisite.malformed', `creation.lifeModules.pendingAwards.${index}`, 'Pending related-Skill prerequisite choice is malformed.'))
      return
    }
    if (award.skillFieldChoice) {
      let field
      try { field = getSkillField(award.skillFieldChoice.fieldId) } catch { /* malformed below */ }
      const component = field?.variableComponentSkills?.find((entry) => entry.id === award.skillFieldChoice?.componentId)
      const grant = state.selectedSkillFields.find((entry) => entry.schoolModuleId === award.moduleId && entry.fieldId === award.skillFieldChoice?.fieldId)
      if (
        !selectedIds.has(award.moduleId) || !grant || !component || award.kind !== 'any-skill-choice' ||
        award.requiredSkillId !== component.skillId || award.xpPerGrant !== grant.xpPerSkill || award.remainingGrants !== 1 ||
        award.allocationMode !== 'fixed-grants' || award.allowedTargetTypes.length !== 1 || award.allowedTargetTypes[0] !== 'skill' ||
        !award.source.sourceId
      ) issues.push(issue('life-modules.pending-field-skill.malformed', `creation.lifeModules.pendingAwards.${index}`, 'Pending variable Field-Skill choice is malformed.'))
      return
    }
    let catalogAward: LifeModuleAward | undefined
    try { catalogAward = effectiveLifeModuleAwards(character, getLifeModule(award.moduleId)).find((entry) => entry.id === award.awardId) } catch { /* malformed below */ }
    const poolAward = catalogAward?.kind === 'flexible-xp' && catalogAward.allocationMode === 'pool' ? catalogAward : undefined
    const isPool = poolAward !== undefined
    const expectedXp = catalogAward?.kind === 'flexible-xp' ? (catalogAward.allocationMode === 'pool' ? 0 : catalogAward.xpPerGrant) : catalogAward && 'xp' in catalogAward ? catalogAward.xp : undefined
    const expectedTypes = catalogAward?.kind === 'flexible-xp' ? catalogAward.allowedTargetTypes : catalogAward && ['language-choice', 'affiliation-skill-choice', 'any-skill-choice', 'multi-skill-choice', 'modeled-skill-choice'].includes(catalogAward.kind) ? ['skill'] : []
    const expectedSkill = catalogAward?.kind === 'language-choice' ? 'skill.language' : catalogAward?.kind === 'affiliation-skill-choice' || catalogAward?.kind === 'any-skill-choice' || catalogAward?.kind === 'multi-skill-choice' ? catalogAward.skillId : undefined
    if (
      !selectedIds.has(award.moduleId) ||
      !award.awardId ||
      !Number.isFinite(award.xpPerGrant) ||
      !Number.isInteger(award.remainingGrants) ||
      (isPool ? award.remainingGrants !== 0 || !Number.isInteger(award.remainingXp) || award.remainingXp! <= 0 || award.remainingXp! > poolAward.totalXp : award.remainingGrants <= 0) ||
      award.allowedTargetTypes.length === 0 ||
      !award.source.sourceId ||
      !catalogAward ||
      catalogAward.kind !== award.kind ||
      expectedXp !== award.xpPerGrant ||
      expectedTypes.length !== award.allowedTargetTypes.length ||
      expectedTypes.some((type) => !award.allowedTargetTypes.includes(type as 'attribute' | 'trait' | 'skill')) ||
      expectedSkill !== award.requiredSkillId ||
      (catalogAward?.kind === 'modeled-skill-choice' && award.distinctDestinations !== catalogAward.distinct) ||
      (catalogAward?.kind === 'flexible-xp' && catalogAward.allocationMode !== 'pool' && JSON.stringify(award.excludedTargetIds ?? []) !== JSON.stringify(catalogAward.excludedTargetIds ?? [])) ||
      (isPool && (award.allocationMode !== 'pool' || JSON.stringify(award.maxXpPerTarget ?? {}) !== JSON.stringify(poolAward.maxXpPerTarget ?? {})))
    ) {
      issues.push(issue('life-modules.pending-award.malformed', `creation.lifeModules.pendingAwards.${index}`, 'Pending Life Module award state is malformed.'))
    }
  })
  validateResolvedLifeModuleAwards(character, issues, selectedIds)
  validateChoiceGrantBalance(character, issues)
  if (state.pendingAwards.length > 0) issues.push(issue('life-modules.awards.unresolved', 'creation.lifeModules.pendingAwards', `${state.pendingAwards.length} source-bound award allocation${state.pendingAwards.length === 1 ? ' remains' : 's remain'} unresolved.`, { severity: 'warning' }))
  const hasOutstandingPrerequisite = state.prerequisiteIssues.some((entry) => entry.status === 'outstanding')
  if (hasOutstandingPrerequisite) {
    issues.push(issue('life-modules.prerequisites.outstanding', 'creation.lifeModules.prerequisiteIssues', 'One or more Life Module prerequisites remain outstanding for final validation.', { severity: 'warning', kind: 'prerequisite', gmOverrideAllowed: true }))
  }
  for (const entry of state.deferredEligibility ?? []) {
    if (!entry.id || !entry.subjectId || !entry.requirementId || !entry.source.sourceId || !entry.deferredResolutionAllowed || entry.dependencyKeys.length === 0) {
      issues.push(issue('life-modules.deferred-eligibility.malformed', 'creation.lifeModules.deferredEligibility', 'Deferred eligibility state is malformed.'))
    } else if (entry.status === 'pending') {
      issues.push(issue(`life-modules.deferred-eligibility.pending.${entry.id}`, 'creation.lifeModules.deferredEligibility', `${entry.requiredInformation} remains unresolved.`, { severity: 'warning', kind: 'unresolved' }))
    } else if (entry.status === 'ineligible') {
      issues.push(issue(`life-modules.deferred-eligibility.ineligible.${entry.id}`, 'creation.lifeModules.deferredEligibility', `${entry.subjectId} is ineligible under ${entry.requirementId}.`, { severity: 'warning', kind: 'prerequisite' }))
    }
  }
  if (stage1Count === 1) {
    const expectedPhase = state.finalReview
      ? getFinalReviewBlockers(character).length === 0 ? 'ready-for-final-touches' : 'alpha-final-review'
      : state.phase === 'stage-4-selection' && stage4Count === 0 && stage3Count > 0 && state.pendingAwards.length === 0
      ? 'stage-4-selection'
      : stage4Count >= 1
        ? state.pendingAwards.length > 0
          ? 'stage-4-resolution'
          : 'alpha-stage-4-stop'
      : state.phase === 'stage-3-selection' && stage2Count === 1 && stage4Count === 0 && state.pendingAwards.length === 0
      ? 'stage-3-selection'
      : stage3Count > 0
        ? state.pendingAwards.length > 0
          ? 'stage-3-resolution'
          : 'alpha-stage-3-stop'
        : state.phase === 'stage-2-selection' && stage2Count === 0 && state.pendingAwards.length === 0
          ? 'stage-2-selection'
          : stage2Count === 1
            ? state.pendingAwards.length > 0
              ? 'stage-2-resolution'
              : 'alpha-stage-2-stop'
            : state.pendingAwards.length > 0
              ? 'stage-1-resolution'
              : 'alpha-partial-stop'
    if (state.phase !== expectedPhase) issues.push(issue('life-modules.phase.malformed', 'creation.lifeModules.phase', `Life Module phase should be ${expectedPhase}.`))
    if (expectedPhase === 'alpha-partial-stop' || expectedPhase === 'alpha-stage-2-stop' || expectedPhase === 'alpha-stage-3-stop' || expectedPhase === 'alpha-stage-4-stop') {
      if (state.stopState !== expectedPhase) issues.push(issue('life-modules.stop-state.malformed', 'creation.lifeModules.stopState', 'Completed Life Module award resolution requires the matching Alpha partial-stop state.'))
      const message = expectedPhase === 'alpha-stage-4-stop'
        ? 'Stage 0 through the minimal Stage 4 branch are complete; repeated Stage 4 execution and finalization remain unsupported.'
        : expectedPhase === 'alpha-stage-3-stop'
        ? 'Stage 0 through the minimal Stage 3 branch are complete; the draft may explicitly continue to the minimal Stage 4 branch.'
        : expectedPhase === 'alpha-stage-2-stop'
          ? 'Stage 0 through Stage 2 are complete; the draft may stop here or explicitly continue to the minimal Stage 3 branch.'
          : 'Stage 0 and Stage 1 are complete; the draft may stop here or explicitly continue to Stage 2.'
      issues.push(issue('life-modules.alpha-stop.valid', 'creation.lifeModules.stopState', message, { severity: 'information', kind: 'availability' }))
    } else if (state.stopState !== 'not-eligible') {
      issues.push(issue('life-modules.stop-state.malformed', 'creation.lifeModules.stopState', 'This draft is not eligible for an Alpha partial stop.'))
    }
  }
  if (character.creation.status === 'finalized') {
    issues.push(issue('life-modules.finalization.unsupported', 'creation.status', 'Full Life Module finalization is not implemented in Alpha Slice 9.'))
  }
}

function validateFinalReview(
  character: CharacterDefinition,
  issues: ValidationIssue[],
  stage4Count: number,
): void {
  const state = character.creation.lifeModules!
  const review = state.finalReview
  if (!review) return
  const pool = review.allocationPool
  if (
    review.version !== 1 ||
    !review.enteredAt ||
    stage4Count < 1 ||
    !Array.isArray(review.allocations) ||
    !Array.isArray(review.optimizations) ||
    !Number.isInteger(pool.starting) || pool.starting < 0 ||
    !Number.isInteger(pool.allocated) || pool.allocated < 0 ||
    !Number.isInteger(pool.optimizationReturned) || pool.optimizationReturned < 0 ||
    !Number.isInteger(pool.remaining) || pool.remaining < 0 ||
    pool.starting !== state.moduleXp.remaining ||
    pool.remaining !== pool.starting + pool.optimizationReturned - pool.allocated
  ) issues.push(issue('life-modules.final-review.pool.malformed', 'creation.lifeModules.finalReview', 'Final-review state and allocation-pool accounting are malformed.'))
  if (pool.remaining > 0) issues.push(issue('life-modules.final-review.xp.unallocated', 'creation.lifeModules.finalReview.allocationPool.remaining', `${pool.remaining} XP remains for final allocation.`, { severity: 'warning' }))

  for (const [index, allocation] of review.allocations.entries()) {
    const provenance = character.provenance.find((entry) => entry.id === allocation.provenanceId)
    if (!allocation.id || !allocation.allocatedAt || !Number.isInteger(allocation.xp) || allocation.xp <= 0 || provenance?.kind !== 'player-choice' || !provenance.source?.sourceId || !finalReviewTargetExists(character, allocation.destination)) {
      issues.push(issue('life-modules.final-allocation.malformed', `creation.lifeModules.finalReview.allocations.${index}`, 'Final-allocation entry has an invalid amount, target, timestamp, or provenance.'))
    }
  }
  if (review.allocations.reduce((total, entry) => total + entry.xp, 0) !== pool.allocated) {
    issues.push(issue('life-modules.final-allocation.balance', 'creation.lifeModules.finalReview.allocations', 'Final-allocation records do not match the allocated XP total.'))
  }

  for (const [index, optimization] of review.optimizations.entries()) {
    const provenance = character.provenance.find((entry) => entry.id === optimization.provenanceId)
    if (
      !optimization.id || !optimization.appliedAt ||
      !Number.isInteger(optimization.beforeXp) || !Number.isInteger(optimization.afterXp) ||
      !Number.isInteger(optimization.returnedXp) || optimization.returnedXp <= 0 ||
      optimization.returnedXp !== Math.abs(optimization.beforeXp - optimization.afterXp) ||
      provenance?.kind !== 'derived' || !provenance.source?.sourceId ||
      !optimizationRecordTargetsFullyAttained(optimization) ||
      !finalReviewTargetExists(character, optimization.destination)
    ) issues.push(issue('life-modules.optimization.malformed', `creation.lifeModules.finalReview.optimizations.${index}`, 'Optimization record has invalid XP, target, timestamp, or provenance.'))
  }
  if (review.optimizations.reduce((total, entry) => total + entry.returnedXp, 0) !== pool.optimizationReturned) {
    issues.push(issue('life-modules.optimization.balance', 'creation.lifeModules.finalReview.optimizations', 'Optimization records do not match the XP returned to the final-allocation pool.'))
  }

  character.attributes.forEach((entry, index) => {
    const derived = deriveAttributeLevel(entry.accumulatedXp)
    if (entry.purchasedLevel !== derived) issues.push(issue('life-modules.final-level.attribute.malformed', `attributes.${index}.purchasedLevel`, 'Attribute score does not match its fully attained XP threshold.'))
    if ((derived ?? 0) < 1) issues.push(issue('life-modules.final-level.attribute.minimum', `attributes.${index}`, `${entry.attributeId} must attain score 1 before Final Touches.`))
    const maximum = POINT_BUY_ATTRIBUTE_MAXIMUMS[entry.attributeId]
    if (maximum !== undefined && (derived ?? 0) > maximum) issues.push(issue('life-modules.final-level.attribute.maximum', `attributes.${index}`, `${entry.attributeId} exceeds the modeled Normal Human maximum of ${maximum}.`))
  })
  const progression = characterSkillProgression(character)
  const maximumSkillXp = progression === 'fast' ? 456 : progression === 'slow' ? 684 : 570
  character.skills.forEach((entry, index) => {
    const derived = deriveSkillLevel(entry.accumulatedXp, progression)
    if (entry.level !== derived) issues.push(issue('life-modules.final-level.skill.malformed', `skills.${index}.level`, `Skill level does not match its highest fully attained ${progression} threshold.`))
    if (entry.accumulatedXp > maximumSkillXp) issues.push(issue('life-modules.final-level.skill.maximum', `skills.${index}.accumulatedXp`, `Skill XP exceeds the modeled ${progression} Level +10 maximum and must be optimized.`))
  })
  character.traits.forEach((entry, index) => {
    const derived = phenotypeGrantedTraitPoints(character, entry) ?? deriveTraitPointsForTrait(entry.traitId, entry.accumulatedXp)
    if (entry.attainedTp !== derived || entry.active !== (derived !== null)) issues.push(issue('life-modules.final-level.trait.malformed', `traits.${index}`, 'Trait TP/active state does not match its fully attained XP threshold.'))
    const range = traitModeledRange(entry.traitId)
    const sourceBacked = entry.sourceAwards.length > 0 && entry.sourceAwards.every((award) => character.provenance.find((provenance) => provenance.id === award.provenanceId)?.kind === 'published')
    if (range && !sourceBacked && derived !== null && (derived < range.minimum || derived > range.maximum)) issues.push(issue('life-modules.final-level.trait.range', `traits.${index}`, `${entry.displayName ?? entry.traitId} is outside its modeled TP range.`))
    if (isModeledNegativeTrait(entry.traitId) && entry.accumulatedXp > 0) issues.push(issue('life-modules.negative-trait.positive-xp', `traits.${index}`, `${entry.displayName ?? entry.traitId} is a modeled negative Trait with positive XP and requires explicit Optimization.`))
  })

  for (const conflict of getModeledOpposedTraitConflicts(character)) {
    issues.push(issue('life-modules.opposed-traits.conflict', 'traits', conflict.description))
  }
  if (getOptimizationPreview(character).length > 0) issues.push(issue('life-modules.optimization.outstanding', 'creation.lifeModules.finalReview', 'One or more explicit Optimization opportunities remain.', { severity: 'warning' }))
  validateConflictingPrerequisites(character, issues)

  const cap = negativeTraitXpPurchaseCap(state.moduleXp.starting)
  const purchasedAdditionalXp = review.additionalTraitXp?.reduce((total, entry) => total + entry.gainedXp, 0) ?? 0
  if (
    review.negativeTraitXpPurchase.capXp !== cap ||
    review.negativeTraitXpPurchase.purchasedXp !== purchasedAdditionalXp ||
    purchasedAdditionalXp > cap ||
    review.negativeTraitXpPurchase.uiStatus !== 'deferred'
  ) issues.push(issue('life-modules.negative-trait-xp.malformed', 'creation.lifeModules.finalReview.negativeTraitXpPurchase', 'Negative-Trait XP purchase metadata is malformed or exceeds the aggregate cap.'))

  const blockers = getFinalReviewBlockers(character)
  const expectedReadiness = blockers.length === 0 ? 'ready-for-final-touches' : 'review-required'
  if (review.readiness !== expectedReadiness) issues.push(issue('life-modules.final-review.readiness.malformed', 'creation.lifeModules.finalReview.readiness', `Final-review readiness should be ${expectedReadiness}.`))
  if (expectedReadiness === 'ready-for-final-touches') {
    issues.push(issue('life-modules.final-touches.ready', 'creation.lifeModules.finalReview.readiness', 'Character is ready for Final Touches; equipment purchasing, PDF export, and full finalization remain unsupported.', { severity: 'information', kind: 'availability' }))
  } else {
    blockers.forEach((blocker) => issues.push(issue(`life-modules.final-review.blocked.${blocker.id}`, 'creation.lifeModules.finalReview', blocker.message, { severity: 'warning' })))
  }
}

function optimizationRecordTargetsFullyAttained(record: LifeModuleOptimizationRecord): boolean {
  if (record.reason === 'negative-trait-positive-xp') return record.beforeXp > 0 && record.afterXp === 0
  if (record.reason === 'negative-trait-threshold') return record.beforeXp < 0 && record.afterXp !== record.beforeXp && Math.abs(record.afterXp) % 100 === 0
  if (record.afterXp < 0 || record.afterXp >= record.beforeXp) return false
  if (record.destination.type === 'attribute' || record.destination.type === 'trait') return record.afterXp % 100 === 0
  if (record.afterXp === 0) return record.beforeXp < Math.max(standardSkillXpCost(0), FAST_SKILL_XP_COSTS[0], SLOW_SKILL_XP_COSTS[0])
  return [FAST_SKILL_XP_COSTS, SLOW_SKILL_XP_COSTS].some((costs) => costs.includes(record.afterXp as never)) ||
    Array.from({ length: 11 }, (_, level) => standardSkillXpCost(level)).includes(record.afterXp)
}

function finalReviewTargetExists(character: CharacterDefinition, destination: { type: string; targetId: string; parameter?: { kind: string; value: string }; parameters?: Record<string, string | number | boolean> }): boolean {
  if (destination.type === 'attribute') return character.attributes.some((entry) => entry.attributeId === destination.targetId)
  if (destination.type === 'trait') return character.traits.some((entry) => entry.traitId === destination.targetId && JSON.stringify(entry.parameters) === JSON.stringify(destination.parameters ?? {}))
  if (destination.type === 'skill') return character.skills.some((entry) => finalReviewDestinationKey({ type: 'skill', targetId: entry.address.skillId, displayName: entry.displayName ?? entry.address.skillId, parameter: entry.address.parameter }) === finalReviewDestinationKey({ ...destination, type: 'skill', displayName: destination.targetId }))
  return false
}

function validateConflictingPrerequisites(character: CharacterDefinition, issues: ValidationIssue[]): void {
  const selected = character.creation.lifeModules?.selectedModuleIds ?? []
  const prerequisites = selected.flatMap((moduleId) => {
    try { return getLifeModule(moduleId).prerequisites.map((entry) => ({ moduleId, entry })) } catch { return [] }
  })
  for (const required of prerequisites) {
    if (required.entry.kind !== 'trait') continue
    const traitId = required.entry.traitId
    const conflict = prerequisites.find((item) => item.entry.kind === 'trait-absent' && item.entry.traitId === traitId)
    if (conflict) issues.push(issue('life-modules.prerequisites.conflict', 'creation.lifeModules.prerequisiteIssues', `Conflicting prerequisites for ${traitId} affect ${required.moduleId} and ${conflict.moduleId}.`, { kind: 'prerequisite', gmOverrideAllowed: true }))
  }
}

function validateStage4(
  character: CharacterDefinition,
  issues: ValidationIssue[],
  provenanceIds: Set<string>,
  stage4Entries: CharacterDefinition['lifeModuleHistory'],
): void {
  const stage3Years = character.creation.lifeModules?.selectedSkillFields.reduce((total, grant) => total + grant.chronologyYears, 0) ?? 0
  let stage4Years = 0
  for (const entry of stage4Entries) {
    let definition: LifeModuleDefinition
    try { definition = getLifeModule(entry.moduleId) } catch { continue }
    if (definition.stage !== 4) continue
    stage4Years += definition.chronologyYears ?? 0
    const chronology = character.chronology.find((item) => item.eventId === `${entry.moduleId}.complete` && entry.provenanceIds.includes(item.provenanceId))
    if (!chronology || chronology.date !== `age:${16 + stage3Years + stage4Years}` || !provenanceIds.has(chronology.provenanceId)) {
      issues.push(issue('life-modules.stage-4.age.malformed', 'chronology', 'Stage 4 chronology must accumulate Stage 3 and Stage 4 time and retain occurrence provenance.'))
    }
    if (!definition.repeatPolicy || JSON.stringify(entry.repeatPolicy) !== JSON.stringify(definition.repeatPolicy)) {
      issues.push(issue('life-modules.stage-4.repeat-policy.malformed', 'lifeModuleHistory', 'Stage 4 history must preserve the published repeat-policy metadata.'))
    }
  }
}

function validateResolvedLifeModuleAwards(character: CharacterDefinition, issues: ValidationIssue[], selectedIds: Set<string>): void {
  const state = character.creation.lifeModules!
  const provenanceIds = new Set(character.provenance.map((entry) => entry.id))
  const seen = new Set<string>()
  state.resolvedAwards.forEach((resolved, index) => {
    let module: LifeModuleDefinition | undefined
    try { module = getLifeModule(resolved.moduleId) } catch { /* reported below */ }
    const award = module ? effectiveLifeModuleAwards(character, module).find((entry) => entry.id === resolved.awardId) : undefined
    const key = `${resolved.provenanceId}/${resolved.moduleId}/${resolved.awardId}/${lifeModuleDestinationKey(resolved.destination)}`
    if (seen.has(key) && !(award?.kind === 'flexible-xp' && award.allocationMode === 'pool')) issues.push(issue('life-modules.resolution.duplicate', `creation.lifeModules.resolvedAwards.${index}`, 'A required choice cannot use the same destination more than once.'))
    seen.add(key)
    if (!selectedIds.has(resolved.moduleId) || !award || award.kind === 'fixed' || award.kind === 'affiliation-bound-skill' || award.kind === 'choice-package' || award.kind === 'conditional' || award.kind === 'field-grant') {
      issues.push(issue('life-modules.resolution.unknown', `creation.lifeModules.resolvedAwards.${index}`, 'Resolved award does not identify a selectable award on a selected module.'))
      return
    }
    const expectedXp = award.kind === 'flexible-xp' ? (award.allocationMode === 'pool' ? null : award.xpPerGrant) : award.xp
    const allowedTypes = award.kind === 'flexible-xp' ? award.allowedTargetTypes : ['skill']
    const outbackArtOrInterest = resolved.awardId === 'outback.skill.art-or-interest'
    const requiredSkillId = !outbackArtOrInterest && (award.kind === 'affiliation-skill-choice' || award.kind === 'any-skill-choice' || award.kind === 'multi-skill-choice') ? award.skillId : award.kind === 'language-choice' ? 'skill.language' : undefined
    const targetIdValid = resolved.destination.type === 'attribute'
      ? LIFE_MODULE_ATTRIBUTE_IDS.includes(resolved.destination.targetId)
      : resolved.destination.targetId.startsWith(resolved.destination.type === 'trait' ? 'trait.' : 'skill.')
    const draconisUniversalLanguage = resolved.moduleId === 'stage0.universal-fixed-xp' && resolved.awardId === 'universal.language.affiliation' && state.stage0AffiliationContext?.startsWith('stage0.draconis-combine')
    const languageValid = award.kind !== 'language-choice' || (draconisUniversalLanguage ? resolved.destination.parameter?.value === state.affiliationLanguage : getLifeModuleLanguageSelectorOptions(award.choicesFrom).includes(resolved.destination.parameter?.value ?? ''))
    const knownChoices = knownPendingChoiceValues({
      kind: award.kind,
      choiceSource: award.kind === 'language-choice' ? award.choicesFrom : undefined,
      requiredSkillId: !outbackArtOrInterest && (award.kind === 'affiliation-skill-choice' || award.kind === 'any-skill-choice' || award.kind === 'multi-skill-choice') ? award.skillId : award.kind === 'language-choice' ? 'skill.language' : undefined,
    })
    const openSubject = outbackArtOrInterest ? null : pendingOpenSubject({
      kind: award.kind,
      requiredSkillId,
    })
    const knownChoiceValid = draconisUniversalLanguage || state.awardSelectorVersion !== 1 || openSubject !== null || knownChoices.length === 0 || knownChoices.includes(resolved.destination.parameter?.value ?? '')
    let openSubjectValid = true
    if (openSubject) {
      const selectedValue = resolved.destination.parameter?.value ?? ''
      if (!knownChoices.includes(selectedValue)) {
        try {
          const canonical = openSkillSubjectDestination(openSubject.skillId, selectedValue)
          openSubjectValid = JSON.stringify(canonical) === JSON.stringify(resolved.destination)
        } catch {
          openSubjectValid = false
        }
      }
    }
    let modeledSkillValid = true
    if (award.kind === 'modeled-skill-choice') {
      const value = `${resolved.destination.targetId}/${resolved.destination.parameter?.value ?? ''}`
      const options = modeledSkillChoiceOptions(character)
      modeledSkillValid = options.some((option) => option.value === value && option.displayName === resolved.destination.displayName)
      if (!modeledSkillValid && isOpenSubjectSkillId(resolved.destination.targetId) && options.some((option) => option.value === `${resolved.destination.targetId}/__open__`)) {
        try {
          modeledSkillValid = JSON.stringify(openSkillSubjectDestination(resolved.destination.targetId, resolved.destination.parameter?.value ?? '')) === JSON.stringify(resolved.destination)
        } catch { modeledSkillValid = false }
      }
    }
    if (
      resolved.kind !== award.kind ||
      (expectedXp === null ? !Number.isInteger(resolved.xp) || resolved.xp <= 0 : resolved.xp !== expectedXp) ||
      !allowedTypes.includes(resolved.destination.type) ||
      (requiredSkillId && resolved.destination.targetId !== requiredSkillId) ||
      ((award.kind === 'language-choice' || award.kind === 'affiliation-skill-choice' || award.kind === 'any-skill-choice' || award.kind === 'multi-skill-choice') && !resolved.destination.parameter?.value) ||
      !targetIdValid ||
      !languageValid ||
      !knownChoiceValid ||
      !openSubjectValid ||
      !modeledSkillValid ||
      !resolved.source.sourceId ||
      !provenanceIds.has(resolved.provenanceId)
    ) {
      issues.push(issue('life-modules.resolution.malformed', `creation.lifeModules.resolvedAwards.${index}`, 'Resolved Life Module award violates its source award structure or provenance.'))
    }
  })
  for (const moduleId of selectedIds) {
    let module: LifeModuleDefinition | undefined
    try { module = getLifeModule(moduleId) } catch { continue }
    for (const award of module.awards) {
      if (award.kind !== 'flexible-xp' || award.allocationMode !== 'pool') continue
      const resolved = state.resolvedAwards.filter((entry) => entry.moduleId === moduleId && entry.awardId === award.id)
      for (const target of resolved) {
        const total = resolved.filter((entry) => lifeModuleDestinationKey(entry.destination) === lifeModuleDestinationKey(target.destination)).reduce((sum, entry) => sum + Math.abs(entry.xp), 0)
        const cap = award.maxXpPerTarget?.[target.destination.type]
        if (cap !== undefined && total > cap) issues.push(issue('life-modules.flexible-cap.exceeded', 'creation.lifeModules.resolvedAwards', `${module.displayName} flexible XP exceeds the ${cap} XP cap for one ${target.destination.type}.`))
      }
    }
  }
}

function validateSkillFieldGrants(character: CharacterDefinition, issues: ValidationIssue[], provenanceIds: Set<string>): void {
  const state = character.creation.lifeModules!
  const seen = new Set<string>()
  for (const [index, grant] of state.selectedSkillFields.entries()) {
    let field
    try { field = getSkillField(grant.fieldId) } catch (error) {
      issues.push(issue('life-modules.skill-field.unknown', `creation.lifeModules.selectedSkillFields.${index}.fieldId`, error instanceof Error ? error.message : 'Unknown Skill Field.'))
      continue
    }
    if (seen.has(grant.fieldId)) issues.push(issue('life-modules.skill-field.duplicate', `creation.lifeModules.selectedSkillFields.${index}.fieldId`, 'A Skill Field may not be selected more than once in Alpha Slice 9.'))
    seen.add(grant.fieldId)
    const stage2SibkoGrant = grant.schoolModuleId === 'stage2.trueborn-sibko'
    const school = character.lifeModuleHistory.find((entry) => entry.moduleId === grant.schoolModuleId && (entry.stage === 3 || (stage2SibkoGrant && entry.stage === 2)))
    let schoolDefinition: LifeModuleDefinition | undefined
    try { schoolDefinition = school ? getLifeModule(school.moduleId) : undefined } catch { /* school validation reports this */ }
    const offer = schoolDefinition?.skillFieldSelection?.offers.find((entry) => entry.fieldId === grant.fieldId)
    const stage2SibkoMechWarrior = stage2SibkoGrant && grant.fieldId === 'field.clan-mechwarrior'
    const expectedCategory = stage2SibkoMechWarrior ? 'advanced' : offer?.category
    const expectedPurchaseCostXp = stage2SibkoMechWarrior ? 384 : skillFieldCost(field, offer?.costXpPerSkill ?? 0)
    const expectedXpPerSkill = stage2SibkoMechWarrior ? 80 : offer?.awardedXpPerSkill
    const expectedChronologyYears = stage2SibkoMechWarrior ? 0 : offer?.chronologyYears
    const variableChoices = grant.variableSkillChoices ?? []
    const variableComponents = field.variableComponentSkills ?? []
    const pendingVariableChoices = state.pendingAwards.filter((entry) => entry.skillFieldChoice?.fieldId === field.id && entry.moduleId === grant.schoolModuleId)
    const prerequisiteChoices = grant.prerequisiteSkillChoices ?? []
    const pendingPrerequisiteChoices = state.pendingAwards.filter((entry) => entry.skillFieldPrerequisiteChoice?.fieldId === field.id && entry.moduleId === grant.schoolModuleId)
    if (
      !grant.id ||
      !school ||
      !offer ||
      grant.displayName !== field.displayName ||
      grant.category !== expectedCategory ||
      grant.purchaseCostXp !== expectedPurchaseCostXp ||
      grant.xpPerSkill !== expectedXpPerSkill ||
      grant.chronologyYears !== expectedChronologyYears ||
      !grant.selectedAt ||
      !grant.source.sourceId ||
      !provenanceIds.has(grant.provenanceId) ||
      variableChoices.length + pendingVariableChoices.length !== variableComponents.length ||
      new Set(variableChoices.map((entry) => entry.componentId)).size !== variableChoices.length
    ) {
      issues.push(issue('life-modules.skill-field.malformed', `creation.lifeModules.selectedSkillFields.${index}`, 'Durable Skill Field record does not match its catalog definition, school, cost, chronology, or provenance.'))
    }
    if (field.relatedSkillPrerequisite) {
      if (prerequisiteChoices.length + pendingPrerequisiteChoices.length !== 1) {
        issues.push(issue('life-modules.skill-field.related-skill.malformed', `creation.lifeModules.selectedSkillFields.${index}.prerequisiteSkillChoices`, `${field.displayName} must retain exactly one resolved or pending related-Skill prerequisite choice.`))
      }
      for (const choice of prerequisiteChoices) {
        const key = choice.destination.type === 'skill'
          ? `${choice.destination.targetId}/${choice.destination.parameter?.kind ?? ''}/${choice.destination.parameter?.value.toLowerCase() ?? ''}`
          : ''
        const ledger = character.skills.find((entry) => `${entry.address.skillId}/${entry.address.parameter?.kind ?? ''}/${entry.address.parameter?.value.toLowerCase() ?? ''}` === key)
        if (choice.prerequisiteId !== field.relatedSkillPrerequisite.id || choice.destination.type !== 'skill' || choice.gmApprovalRequired !== true || ledger?.level === null || !ledger) {
          issues.push(issue('life-modules.skill-field.related-skill.choice.malformed', `creation.lifeModules.selectedSkillFields.${index}.prerequisiteSkillChoices`, `${field.displayName} related-Skill prerequisite provenance is malformed or does not identify a possessed concrete Skill.`))
        }
      }
      const tracked = state.prerequisiteIssues.find((entry) => entry.moduleId === field.id && entry.prerequisiteId === field.relatedSkillPrerequisite?.id)
      if (!tracked) issues.push(issue('life-modules.skill-field.related-skill.prerequisite.missing', 'creation.lifeModules.prerequisiteIssues', `${field.displayName} related-Skill prerequisite is not tracked durably.`))
    } else if (prerequisiteChoices.length > 0 || pendingPrerequisiteChoices.length > 0) {
      issues.push(issue('life-modules.skill-field.related-skill.unexpected', `creation.lifeModules.selectedSkillFields.${index}.prerequisiteSkillChoices`, `${field.displayName} has unexpected related-Skill prerequisite state.`))
    }
    for (const choice of variableChoices) {
      const component = variableComponents.find((entry) => entry.id === choice.componentId)
      const parameter = choice.destination.parameter?.value
      const ledger = character.skills.find((entry) => entry.address.skillId === choice.destination.targetId && entry.address.parameter?.value.toLowerCase() === parameter?.toLowerCase())
      let openSubjectValid = false
      if (component?.inputMode === 'open-subject' && parameter) {
        try {
          const canonical = openSkillSubjectDestination(component.skillId, parameter)
          openSubjectValid = canonical.targetId === choice.destination.targetId && canonical.displayName === choice.destination.displayName && canonical.parameter?.value === parameter
        } catch { /* malformed below */ }
      }
      if (
        !component || choice.destination.type !== 'skill' || choice.destination.targetId !== component.skillId ||
        !parameter || (component.inputMode === 'open-subject' ? !openSubjectValid : !component.legalSubskills.includes(parameter)) ||
        !ledger?.sourceAwards.some((award) => award.provenanceId === grant.provenanceId && award.xp === grant.xpPerSkill)
      ) issues.push(issue('life-modules.skill-field.choice.malformed', `creation.lifeModules.selectedSkillFields.${index}.variableSkillChoices`, `${field.displayName} variable Skill choice is malformed or lacks its source award.`))
    }
    for (const component of field.affiliationBoundComponentSkills ?? []) {
      const finalAffiliation = [...character.affiliations].reverse().find((entry) => entry.role === 'final')
      const context = finalAffiliation ? getLifeModuleAffiliationContextByAffiliationId(finalAffiliation.affiliationId) : undefined
      const parameter = component.skillId === 'skill.language'
        ? state.affiliationLanguage
        : component.skillId === 'skill.streetwise'
          ? context?.streetwiseContextLabel
          : context?.protocolContextLabel
      const ledger = character.skills.find((entry) => entry.address.skillId === component.skillId && entry.address.parameter?.value.toLowerCase() === parameter?.toLowerCase())
      if (!ledger?.sourceAwards.some((award) => award.provenanceId === grant.provenanceId && award.xp === grant.xpPerSkill)) {
        issues.push(issue('life-modules.skill-field.affiliation-award.malformed', `creation.lifeModules.selectedSkillFields.${index}`, `${field.displayName} affiliation-bound Skill is missing or malformed.`))
      }
    }
    const waiverRules: Record<string, string> = {
      'field.cavalry': 'cavalry.field',
      'field.mechwarrior': 'mechwarrior.field',
      'field.pilot-battle-armor': 'pilot-battle-armor.field',
    }
    const prerequisiteWaivers = grant.prerequisiteWaivers ?? []
    for (const waiver of prerequisiteWaivers) {
      if (
        grant.schoolModuleId !== 'stage3.solaris-internship' ||
        waiver.sourceModuleId !== grant.schoolModuleId ||
        waiver.prerequisiteId !== waiverRules[grant.fieldId] ||
        !waiver.description
      ) {
        issues.push(issue('life-modules.skill-field.prerequisite-waiver.malformed', `creation.lifeModules.selectedSkillFields.${index}.prerequisiteWaivers`, `${field.displayName} has an unauthorized or malformed prerequisite waiver.`))
      }
    }
    for (const prerequisite of field.prerequisites) {
      const tracked = state.prerequisiteIssues.find((entry) => entry.moduleId === field.id && entry.prerequisiteId === prerequisite.id)
      const waiver = prerequisiteWaivers.find((entry) => entry.prerequisiteId === prerequisite.id)
      const expectedStatus = waiver ? 'waived' : (skillFieldPrerequisiteSatisfied(character, prerequisite) ? 'satisfied' : 'outstanding')
      const descriptionMatches = waiver ? tracked?.description.startsWith(`${prerequisite.description} — waived only`) : tracked?.description === prerequisite.description
      if (!tracked || !descriptionMatches) {
        issues.push(issue('life-modules.skill-field.prerequisite.missing', 'creation.lifeModules.prerequisiteIssues', `${field.displayName} prerequisite ${prerequisite.description} is not tracked durably.`))
      } else if (tracked.status !== 'gm-override' && tracked.status !== expectedStatus) {
        issues.push(issue('life-modules.skill-field.prerequisite.malformed', 'creation.lifeModules.prerequisiteIssues', `${field.displayName} prerequisite ${prerequisite.description} has an incorrect status.`))
      }
    }
  }

  const stage3Entries = character.lifeModuleHistory.filter((entry) => entry.stage === 3)
  const nonStage3Fields = state.selectedSkillFields.filter((grant) => grant.schoolModuleId !== 'stage2.trueborn-sibko')
  if (stage3Entries.length === 0) {
    if (nonStage3Fields.length > 0) issues.push(issue('life-modules.skill-field.without-school', 'creation.lifeModules.selectedSkillFields', 'Skill Fields require a selected Stage 3 school.'))
    return
  }
  let expectedAge = 16
  for (const stage3 of stage3Entries) {
    let school: LifeModuleDefinition | undefined
    try { school = getLifeModule(stage3.moduleId) } catch { continue }
    const policy = school.skillFieldSelection
    if (!policy) {
      issues.push(issue('life-modules.skill-field.policy.missing', 'lifeModuleHistory', `${school.displayName} has no Skill Field policy.`))
      continue
    }
    const grants = state.selectedSkillFields.filter((grant) => grant.schoolModuleId === stage3.moduleId)
    const basicCount = grants.filter((grant) => grant.category === 'basic').length
    const advancedCount = grants.filter((grant) => grant.category === 'advanced').length
    if (basicCount !== policy.exactlyBasic) issues.push(issue('life-modules.skill-field.basic.required', 'creation.lifeModules.selectedSkillFields', `${school.displayName} requires exactly one Basic Skill Field.`))
    if (advancedCount < policy.minimumAdvanced) issues.push(issue('life-modules.skill-field.advanced.required', 'creation.lifeModules.selectedSkillFields', `${school.displayName} requires at least one Advanced Skill Field.`))
    if (grants.length > policy.maximumTotal) issues.push(issue('life-modules.skill-field.maximum', 'creation.lifeModules.selectedSkillFields', `${school.displayName} permits no more than ${policy.maximumTotal} Skill Fields.`))
    expectedAge += grants.reduce((total, grant) => total + grant.chronologyYears, 0)
    const chronology = character.chronology.find((entry) => entry.eventId === `${stage3.moduleId}.complete`)
    if (!chronology || chronology.date !== `age:${expectedAge}` || !provenanceIds.has(chronology.provenanceId)) {
      issues.push(issue('life-modules.stage-3.age.malformed', 'chronology', 'Each Stage 3 chronology entry must accumulate all previously committed Skill Field time and retain valid provenance.'))
    }
  }
}

function skillFieldPrerequisiteSatisfied(character: CharacterDefinition, prerequisite: LifeModulePrerequisite): boolean {
  if (prerequisite.kind === 'phenotype') return character.phenotypeId === prerequisite.phenotypeId
  if (prerequisite.kind === 'clan-caste') return character.clanCaste?.id === prerequisite.casteId
  if (prerequisite.kind === 'birth-origin') return character.clanBirthOrigin?.id === prerequisite.birthOrigin
  if (prerequisite.kind === 'attribute-minimum') return attributeLegality(character, prerequisite.attributeId).effectiveScore >= prerequisite.minimum
  if (prerequisite.kind === 'skill-field') return prerequisite.fieldIds.some((fieldId) => character.creation.lifeModules?.selectedSkillFields.some((grant) => grant.fieldId === fieldId))
  if (prerequisite.kind === 'trait') return character.traits.some((entry) => entry.traitId === prerequisite.traitId && entry.active)
  if (prerequisite.kind === 'trait-minimum') return character.traits.some((entry) => entry.traitId === prerequisite.traitId && (entry.attainedTp ?? 0) >= prerequisite.minimum)
  if (prerequisite.kind === 'trait-absent') return !character.traits.some((entry) => entry.traitId === prerequisite.traitId && entry.active)
  if (prerequisite.kind === 'affiliation') {
    const matchesIdentity = prerequisite.affiliationId
      ? character.affiliations.some((entry) => entry.affiliationId === prerequisite.affiliationId)
      : character.affiliations.length > 0
    return matchesIdentity && (prerequisite.classification !== 'non-clan' || character.affiliations.every((entry) => !entry.affiliationId.startsWith('affiliation.clan')))
  }
  if (prerequisite.kind === 'any-of') return prerequisite.options.some((option) => skillFieldPrerequisiteSatisfied(character, option))
  return false
}

const LIFE_MODULE_ATTRIBUTE_IDS = ['STR', 'BOD', 'DEX', 'RFL', 'INT', 'WIL', 'CHA', 'EDG']
function validateChoiceGrantBalance(character: CharacterDefinition, issues: ValidationIssue[]): void {
  const state = character.creation.lifeModules!
  const seen = new Set<string>()
  for (const requirement of state.choiceGrantRequirements) {
    const key = requirement.provenanceId ? `${requirement.provenanceId}/${requirement.moduleId}/${requirement.awardId}` : `${requirement.moduleId}/${requirement.awardId}`
    let module: LifeModuleDefinition | undefined
    try { module = getLifeModule(requirement.moduleId) } catch { /* handled below */ }
    const award = module ? effectiveLifeModuleAwards(character, module).find((entry) => entry.id === requirement.awardId) : undefined
    const catalogCount = award ? lifeModuleAwardGrantCount(award) : null
    if (seen.has(key) || !state.selectedModuleIds.includes(requirement.moduleId) || catalogCount === null || requirement.requiredGrants !== catalogCount) {
      issues.push(issue('life-modules.choice-requirement.malformed', 'creation.lifeModules.choiceGrantRequirements', 'Choice grant requirements must uniquely match selected catalog awards.'))
      continue
    }
    seen.add(key)
    const matchingResolved = state.resolvedAwards.filter((entry) => entry.moduleId === requirement.moduleId && entry.awardId === requirement.awardId && (!requirement.provenanceId || entry.provenanceId === requirement.provenanceId))
    const resolved = matchingResolved.length
    const matchingPending = state.pendingAwards.filter((entry) => entry.moduleId === requirement.moduleId && entry.awardId === requirement.awardId && (!requirement.provenanceId || entry.provenanceId === requirement.provenanceId))
    const pending = matchingPending.reduce((total, entry) => total + entry.remainingGrants, 0)
    const poolBalanced = requirement.allocationMode === 'pool'
      ? matchingResolved.reduce((total, entry) => total + Math.abs(entry.xp), 0) + matchingPending.reduce((total, entry) => total + (entry.remainingXp ?? 0), 0) === requirement.requiredXp
      : resolved + pending === requirement.requiredGrants
    if (!poolBalanced || matchingPending.length > 1) {
      issues.push(issue('life-modules.choice-count.malformed', 'creation.lifeModules', `${module?.displayName ?? requirement.moduleId}: ${requirement.awardId} does not preserve its required choice count.`))
    }
  }
  if (state.awardResolutionVersion === 1) {
    for (const moduleId of state.selectedModuleIds) {
      let module: LifeModuleDefinition | undefined
      try { module = getLifeModule(moduleId) } catch { continue }
      if (moduleId === 'stage4.comstar-word-of-blake-service') continue
      for (const award of effectiveLifeModuleAwards(character, module)) {
        if (state.stage0SubAffiliation === 'no' && (award.id.startsWith('commonality.') || award.id.startsWith('crucis.'))) continue
        const hasRequirement = state.choiceGrantRequirements.some((requirement) => requirement.moduleId === moduleId && requirement.awardId === award.id)
        if (lifeModuleAwardGrantCount(award) !== null && !hasRequirement) {
          issues.push(issue('life-modules.choice-requirement.missing', 'creation.lifeModules.choiceGrantRequirements', `${module.displayName}: ${award.id} is missing its required grant record.`))
        }
      }
    }
  } else if (state.awardResolutionVersion !== 0) {
    issues.push(issue('life-modules.award-resolution-version.unsupported', 'creation.lifeModules.awardResolutionVersion', 'Life Module award-resolution state version is unsupported.'))
  }
}

function lifeModuleAwardGrantCount(award: LifeModuleAward): number | null {
  if (award.kind === 'language-choice' || award.kind === 'affiliation-skill-choice') return 1
  if (award.kind === 'any-skill-choice' || award.kind === 'multi-skill-choice' || award.kind === 'modeled-skill-choice') return award.count
  if (award.kind === 'flexible-xp') return award.allocationMode === 'pool' ? 0 : award.count
  return null
}

function effectiveLifeModuleAwards(character: CharacterDefinition, module: LifeModuleDefinition): LifeModuleAward[] {
  const state = character.creation.lifeModules
  if (module.id !== INDEPENDENT_ID || !state || !state.stage0SubAffiliation || state.stage0SubAffiliation === 'no') return module.awards
  try {
    return [...module.awards, ...getLifeModule(state.stage0SubAffiliation).awards]
  } catch {
    return module.awards
  }
}

function lifeModuleDestinationKey(destination: { type: string; targetId: string; parameter?: { kind: string; value: string }; parameters?: Record<string, string | number | boolean> }): string {
  return `${destination.type}/${destination.targetId.toLowerCase()}/${destination.parameter?.kind.toLowerCase() ?? ''}/${destination.parameter?.value.toLowerCase() ?? ''}/${JSON.stringify(destination.parameters ?? {})}`
}

function validatePointBuy(character: CharacterDefinition, issues: ValidationIssue[]): void {
  const pointBuy = character.creation.pointBuy
  if (!pointBuy?.source.sourceId || !pointBuy.costTableSource.sourceId) {
    issues.push(issue('point-buy.source.required', 'creation.pointBuy', 'Point Buy rules and XP-cost sources are required.'))
  }
  const { starting, remaining, allocated } = character.xp.creation
  if (!Number.isInteger(starting) || starting < 800) {
    issues.push(issue('point-buy.starting-xp.valid', 'xp.creation.starting', 'Point Buy starting XP must be a whole number of at least 800.'))
  }
  const attributeIds = new Set<string>()
  if (character.attributes.length !== 8) {
    issues.push(issue('point-buy.attributes.complete', 'attributes', 'Point Buy requires all eight Attributes.'))
  }
  character.attributes.forEach((entry, index) => {
    const maximum = POINT_BUY_ATTRIBUTE_MAXIMUMS[entry.attributeId]
    if (attributeIds.has(entry.attributeId)) {
      issues.push(issue('point-buy.attribute.duplicate', `attributes.${index}.attributeId`, 'Point Buy Attribute IDs must be unique.'))
    }
    attributeIds.add(entry.attributeId)
    if (
      maximum === undefined ||
      !Number.isInteger(entry.purchasedLevel) ||
      (entry.purchasedLevel ?? 0) < 1 ||
      (entry.purchasedLevel ?? 0) > maximum ||
      entry.accumulatedXp !== (entry.purchasedLevel ?? 0) * 100
    ) {
      issues.push(issue('point-buy.attribute.valid', `attributes.${index}`, 'Point Buy Attribute level or XP is malformed.'))
    }
  })
  character.skills.forEach((entry, index) => {
    if (!entry.address.skillId || (entry.address.parameter && !entry.address.parameter.value.trim())) {
      issues.push(issue('point-buy.skill.address.valid', `skills.${index}.address`, 'Point Buy Skill/subskill address is malformed.'))
    }
    try {
      const definition = getPointBuySkill(entry.address.skillId)
      if (definition.parameter?.required && !entry.address.parameter?.value.trim()) {
        issues.push(issue('point-buy.skill.subskill.required', `skills.${index}.address.parameter`, `${definition.displayName} requires a concrete subskill.`))
      }
      if (!definition.parameter && entry.address.parameter) {
        issues.push(issue('point-buy.skill.subskill.prohibited', `skills.${index}.address.parameter`, `${definition.displayName} does not accept a subskill.`))
      }
      if (entry.accumulatedXp !== standardSkillXpCost(entry.level)) {
        issues.push(issue('point-buy.skill.xp.valid', `skills.${index}.accumulatedXp`, 'Point Buy Skill XP does not match its standard level cost.'))
      }
    } catch (error) {
      issues.push(issue('point-buy.skill.valid', `skills.${index}`, error instanceof Error ? error.message : 'Point Buy Skill is malformed.'))
    }
  })
  character.traits.forEach((entry, index) => {
    if (
      !entry.traitId ||
      !Number.isInteger(entry.attainedTp) ||
      entry.attainedTp === 0 ||
      entry.accumulatedXp !== (entry.attainedTp ?? 0) * 100 ||
      !entry.active
    ) {
      issues.push(issue('point-buy.trait.valid', `traits.${index}`, 'Point Buy Trait purchase is malformed.'))
    }
    try {
      const definition = getPointBuyTrait(entry.traitId)
      if (!definition.allowedTp.includes(entry.attainedTp ?? 0)) {
        issues.push(issue('point-buy.trait.tp.valid', `traits.${index}.attainedTp`, `${definition.displayName} TP is outside the Point Buy v0.1 catalog range.`))
      }
      if (definition.parameter?.required) {
        const value = entry.parameters[definition.parameter.key]
        if (typeof value !== 'string' || !value.trim()) {
          issues.push(issue('point-buy.trait.parameter.required', `traits.${index}.parameters`, `${definition.displayName} requires a concrete ${definition.parameter.label.toLowerCase()}.`))
        }
      }
    } catch (error) {
      issues.push(issue('point-buy.trait.catalog.valid', `traits.${index}.traitId`, error instanceof Error ? error.message : 'Point Buy Trait is malformed.'))
    }
  })
  const calculatedAllocated = calculatePointBuyAllocatedXp(character)
  if (allocated !== calculatedAllocated || remaining !== starting - calculatedAllocated) {
    issues.push(issue('point-buy.xp.balance', 'xp.creation', 'Point Buy allocated and remaining XP do not reconcile with the ledgers.'))
  }
  if (remaining < 0) {
    issues.push(issue('point-buy.xp.overspent', 'xp.creation.remaining', 'Point Buy creation XP cannot be overspent.'))
  }
  const negativeCeiling = Math.floor(starting * 0.1)
  if (calculateNegativeTraitXp(character) > negativeCeiling) {
    issues.push(issue('point-buy.negative-trait-xp.limit', 'traits', `Negative Traits may generate at most ${negativeCeiling} XP.`))
  }
  if (remaining > 0) {
    issues.push(issue('point-buy.xp.unspent', 'xp.creation.remaining', 'Creation XP remains unspent; the character is a draft and cannot enter play.', { severity: 'warning' }))
  }
  if (character.creation.status === 'finalized' && remaining !== 0) {
    issues.push(issue('point-buy.finalization.xp', 'creation.status', 'A finalized Point Buy character must have no unspent creation XP.'))
  }
  const hasPerception = character.skills.some((entry) => entry.address.skillId === 'skill.perception' && entry.level !== null)
  const languages = character.skills.filter((entry) => entry.address.skillId === 'skill.language' && entry.level !== null)
  const hasEnglish = languages.some((entry) => entry.address.parameter?.value.toLowerCase() === 'english')
  if (!hasPerception || !hasEnglish || languages.length < 2) {
    issues.push(issue('point-buy.required-skills.outstanding', 'skills', 'Required Skills remain outstanding: Perception +0, Language/English +0, and another affiliation language +0.', { severity: 'warning' }))
  }
}
