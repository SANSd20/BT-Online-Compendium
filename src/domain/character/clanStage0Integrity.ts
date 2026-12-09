import { UNIVERSAL_STAGE_0_ID } from '../lifeModules/catalog'
import type { LifeModuleDestination } from '../lifeModules/model'
import type { SourceCitation } from '../rules/model'
import type { CharacterDefinition, XpAward } from './model'
import { getClanAffiliationContext } from '../lifeModules/affiliations'
import { clanCasteChoices } from './clanChoiceOwnership'
import { clanBirthOriginState, isClanBirthOrigin, isClanCasteId, isClanWarriorIdentity, isHomeworldClanId, isInvadingClanId, type ClanBirthOrigin } from './clanIdentity'
import { isClanAffiliationPackageId, CLAN_AFFILIATION_PACKAGES, CLAN_CASTE_PACKAGES } from './clanPackages'
import { clanPackageHistoryPackageId, resolveHomeworldClanHistory } from './clanPackageHistory'
import { CLAN_WARRIOR_PACKAGE_IDS, resolveClanParentOrCasteAwards } from './clanParentOrCasteAwards'
import { evaluateClanStage0Eligibility } from './clanStage0Eligibility'
import { clanUniversalIntegrityIssue } from './clanUniversalIntegrity'
import { resolveInvadingClanPackage } from './invadingClanPackages'
import { CLAN_PHENOTYPE_SOURCE, getPhenotypeDefinition, isPhenotypeId, phenotypeGrantedTraitPoints, phenotypeTraitGrant } from './phenotypes'

export function clanTraitRestriction(character: CharacterDefinition, traitId: string, origin: ClanBirthOrigin | undefined = character.clanBirthOrigin?.id): string | undefined {
  if (traitId === 'trait.property') return 'Clan characters cannot take the Property Trait (pp. 69–70).'
  if (traitId === 'trait.extra-income') return 'Clan characters cannot take the Extra Income Trait (pp. 69–70).'
  if (traitId === 'trait.title' && (origin !== 'trueborn' || !character.traits.some((trait) => trait.traitId === 'trait.trueborn' && trait.active))) {
    return 'Clan Title (Bloodname) requires the Trueborn Trait (pp. 69–70, 109).'
  }
}

const sameSource = (actual: SourceCitation | undefined, expected: SourceCitation) =>
  actual?.sourceId === expected.sourceId && actual.edition === expected.edition
  && actual.page === expected.page && actual.ruleId === expected.ruleId

function awardKey(destination: LifeModuleDestination, xp: number): string {
  if (destination.type === 'attribute') return JSON.stringify(['attribute', destination.attributeId, xp])
  if (destination.type === 'skill') {
    const { skillId, parameter } = destination.address
    return JSON.stringify(['skill', skillId, parameter?.kind, parameter?.value, xp])
  }
  return JSON.stringify(['trait', destination.traitId, Object.entries(destination.parameters ?? {}).sort(), xp])
}

function ownedAwardKeys(character: CharacterDefinition, provenanceId: string): string[] | undefined {
  const ids = new Set<string>()
  const keys: string[] = []
  const collect = (destination: LifeModuleDestination, awards: XpAward[]) => {
    for (const award of awards) {
      if (award.provenanceId !== provenanceId) continue
      ids.add(award.id)
      keys.push(awardKey(destination, award.xp))
    }
  }
  for (const entry of character.attributes) collect({ type: 'attribute', attributeId: entry.attributeId }, entry.sourceAwards)
  for (const entry of character.skills) collect({ type: 'skill', address: entry.address, displayName: '' }, entry.sourceAwards)
  for (const entry of character.traits) collect({ type: 'trait', traitId: entry.traitId, parameters: entry.parameters, displayName: '' }, entry.sourceAwards)
  return ids.size === keys.length ? keys.sort() : undefined
}

function sameKeys(actual: readonly string[] | undefined, expected: readonly string[]): boolean {
  return actual?.length === expected.length && expected.every((key, index) => actual[index] === key)
}

function validateModule(character: CharacterDefinition, moduleId: string, cost: number, source: SourceCitation, expected: string[]): string | undefined {
  const histories = character.lifeModuleHistory.filter((entry) => entry.moduleId === moduleId)
  const history = histories[0]
  const id = history?.provenanceIds[0]
  const origins = character.provenance.filter((entry) => entry.id === id)
  if (histories.length !== 1 || history.stage !== 0 || history.costXp !== cost || !sameSource(history.source, source)
    || history.provenanceIds.length !== 1 || origins.length !== 1 || origins[0].kind !== 'published'
    || !sameSource(origins[0].source, source)
    || character.creation.lifeModules?.selectedModuleIds.filter((entry) => entry === moduleId).length !== 1
    || !sameKeys(ownedAwardKeys(character, id), expected.sort())) {
    return `Completed Clan Stage 0 package ${moduleId} has missing or inconsistent history, awards, or provenance.`
  }
}

function hasClanPackageEvidence(character: CharacterDefinition): boolean {
  const isPackage = (id: string) => id.startsWith('stage0.clan-package.') || id.startsWith('stage0.clan-sub-affiliation.')
  return Boolean(character.clanSubAffiliationId || character.clanAffiliationPackageId || character.clanCastePackageId
    || character.clanWarriorIdentity || character.clanFieldAptitude || character.clanPackageHistory?.length
    || character.clanLanguageSelections?.length || character.lifeModuleHistory.some(({ moduleId }) => isPackage(moduleId))
    || character.creation.lifeModules?.selectedModuleIds.some(isPackage))
}

export function isClanCharacterRecord(character: CharacterDefinition): boolean {
  return Boolean(character.clanIdentity || character.clanCaste || character.clanBirthOrigin || character.clanSubAffiliationDraft
    || character.affiliations.some(({ affiliationId }) => affiliationId === 'affiliation.clan')
    || hasClanPackageEvidence(character))
}

function isUnfinishedClanDraft(character: CharacterDefinition): boolean {
  const state = character.creation.lifeModules
  return character.creation.method === 'life-modules' && Boolean(character.clanSubAffiliationDraft) && state?.currentStage === 0
    && (state.phase === 'stage-0-universal' || state.phase === 'stage-0-affiliation')
    && !state.finalReview && !character.creation.finalTouches && !hasClanPackageEvidence(character)
    && character.lifeModuleHistory.every(({ moduleId }) => moduleId === UNIVERSAL_STAGE_0_ID)
    && state.selectedModuleIds.every((id) => id === UNIVERSAL_STAGE_0_ID)
}

export function validateCompletedClanStage0(character: CharacterDefinition, boundary?: 'completed' | 'import'): string[] {
  const { clanBirthOrigin, clanAffiliationPackageId: parent, clanSubAffiliationId: clan, clanCastePackageId: castePackage, clanWarriorIdentity } = character
  const birthSource = clanBirthOriginState('trueborn').source
  const originEntries = character.provenance.filter((entry) =>
    entry.description.startsWith('Clan birth origin:') || sameSource(entry.source, birthSource))
  const hasUnifiedPhenotype = character.provenance.some((entry) => sameSource(entry.source, CLAN_PHENOTYPE_SOURCE))
  if (originEntries.length === 0 && !hasUnifiedPhenotype) {
    if (!boundary) return [] // Standalone mechanical operations are validated in memory.
    if (boundary === 'import' && (!isClanCharacterRecord(character) || isUnfinishedClanDraft(character))) return []
  }

  const caste = character.clanCaste?.id
  const phenotypeId = character.phenotypeId
  if (!isClanAffiliationPackageId(parent) || !clan || !isClanCasteId(caste) || !isClanBirthOrigin(clanBirthOrigin?.id)
    || !isPhenotypeId(phenotypeId) || character.clanIdentity?.id !== 'affiliation.clan'
    || !character.affiliations.some((entry) => entry.affiliationId === 'affiliation.clan')
    || (parent === 'homeworld-clan' ? !isHomeworldClanId(clan) : !isInvadingClanId(clan))) {
    return ['Completed Clan Stage 0 requires canonical parent, individual Clan, caste, Phenotype and birth-origin identities.']
  }
  const expectedCaste = caste === 'warrior'
    ? isClanWarriorIdentity(clanWarriorIdentity) && CLAN_WARRIOR_PACKAGE_IDS[clanWarriorIdentity]
    : caste
  if (!expectedCaste || castePackage !== expectedCaste) return ['Completed Clan Stage 0 caste package does not match its identity.']

  const record = character.clanPackageHistory?.[0]
  if (character.clanPackageHistory?.length !== 1 || !record || record.clanId !== clan
    || record.packageId !== clanPackageHistoryPackageId(clan)) return ['Completed Clan Stage 0 requires exactly one matching individual package history.']

  const errors: string[] = []
  const expectedOrigin = clanBirthOriginState(clanBirthOrigin.id)
  if (originEntries.length !== 1 || originEntries[0].kind !== 'published' || !sameSource(originEntries[0].source, birthSource)
    || originEntries[0].description !== `Clan birth origin: ${expectedOrigin.displayName}`
    || !sameSource(clanBirthOrigin.source, birthSource)) {
    errors.push('Completed Clan Stage 0 birth-origin provenance does not match the canonical birth origin.')
  }
  const check = (error: string | undefined) => { if (error) errors.push(error) }
  const context = getClanAffiliationContext(parent)
  check(clanUniversalIntegrityIssue(character, context.id, context.primaryLanguage))
  const parentMetadata = CLAN_AFFILIATION_PACKAGES.find((entry) => entry.id === parent)!
  const parentAwards = resolveClanParentOrCasteAwards({ packageId: parent }).awards
  check(validateModule(character, `stage0.clan-package.${parent}`, parentMetadata.moduleCostXp, parentMetadata.source, parentAwards.map(([destination, xp]) => awardKey(destination, xp))))

  const casteModule = `stage0.clan-package.${castePackage}`
  const choices = Object.fromEntries((record.choices ?? []).map(({ id, option }) => [id, option]))
  const casteChoices: Record<string, string> = {}
  const notes = character.lifeModuleHistory.find((entry) => entry.moduleId === casteModule)?.notes ?? []
  for (const { id, skillId, xp } of clanCasteChoices(caste)) {
    const prefix = `${id} → ${skillId.slice('skill.'.length).replace(/^./, (letter) => letter.toUpperCase())}/`
    const suffix = ` (+${xp} XP)`
    const matching = notes.filter((note) => note.startsWith(prefix) && note.endsWith(suffix))
    if (matching.length === 1) casteChoices[id] = matching[0].slice(prefix.length, -suffix.length)
  }
  try {
    const eligible = evaluateClanStage0Eligibility({ category: parent, clanId: clan, caste, phenotypeId, birthOrigin: clanBirthOrigin.id, warriorIdentity: clanWarriorIdentity, choices: { ...choices, ...casteChoices } })
    if (eligible.status !== 'eligible') errors.push(...eligible.reasons)

    const casteMetadata = CLAN_CASTE_PACKAGES.find((entry) => entry.id === castePackage)!
    const casteAwards = resolveClanParentOrCasteAwards({ packageId: castePackage, choices: casteChoices })
    if (notes.length !== 1 + casteAwards.consumedChoices.length || casteAwards.consumedChoices.some((note) => !notes.includes(note))) {
      errors.push('Completed Clan Stage 0 caste choice history cannot be reconciled.')
    }
    check(validateModule(character, casteModule, 0, casteMetadata.source, casteAwards.awards.map(([destination, xp]) => awardKey(destination, xp))))

    if (isHomeworldClanId(clan)) {
      const resolved = resolveHomeworldClanHistory(clan, caste, choices)
      const expected = resolved.history
      if (!sameSource(record.source, expected.source) || record.parentPackageId !== undefined
        || record.awards.length !== expected.awards.length || expected.awards.some((award) => !record.awards.some((actual) =>
          actual.id === award.id && actual.type === award.type && actual.amount === award.amount && actual.destination === award.destination
          && actual.subject === award.subject && actual.condition === undefined && actual.packageId === award.packageId && sameSource(actual.source, award.source)))
        || record.choices.length !== expected.choices.length || expected.choices.some((choice) => !record.choices.some((actual) =>
          actual.id === choice.id && actual.option === choice.option && actual.resolvedDestination === choice.resolvedDestination
          && actual.awardId === choice.awardId && actual.choiceType === choice.choiceType && actual.packageId === choice.packageId && sameSource(actual.source, choice.source)))) {
        errors.push('Completed Homeworld Clan award or choice history does not match the canonical package.')
      }
      check(validateModule(character, record.packageId, 0, expected.source, resolved.destinations.map(({ destination, xp }) => awardKey(destination, xp))))
      const languages = resolved.choices.filter((choice) => choice.language)
      const metadata = character.clanLanguageSelections ?? []
      if (metadata.length !== languages.length || languages.some((choice) => !metadata.some((entry) =>
        entry.id === choice.id && entry.language === choice.language && entry.packageId === record.packageId && sameSource(entry.source, choice.source)))) {
        errors.push('Completed Homeworld Clan metadata-only language choices do not match their package history.')
      }
    } else if (isInvadingClanId(clan)) {
      const resolved = resolveInvadingClanPackage(clan, choices)
      check(validateModule(character, record.packageId, 0, resolved.pkg.identity.source, resolved.awards.map(({ destination, xp }) => awardKey(destination, xp))))
      if (character.clanLanguageSelections?.length) errors.push('Invading Clan Stage 0 cannot contain Homeworld language choice metadata.')
    }
  } catch (error) {
    errors.push(`Completed Clan Stage 0 choices or awards cannot be reconciled: ${error instanceof Error ? error.message : String(error)}`)
  }

  const phenotype = getPhenotypeDefinition(phenotypeId)!
  const aptitude = character.clanFieldAptitude
  const expectedAptitude = phenotype.fieldAptitude
  if (expectedAptitude
    ? aptitude?.id !== expectedAptitude.id || aptitude.phenotypeId !== phenotypeId || aptitude.support !== 'supported'
      || !sameKeys(aptitude.associatedFieldIds, [...expectedAptitude.associatedFieldIds])
    : aptitude !== undefined) errors.push('Completed Clan Stage 0 Field Aptitude does not match the Phenotype.')
  for (const id of phenotype.bonusTraitIds) {
    if (id === `trait.${expectedAptitude?.id}`) continue
    const grant = phenotypeTraitGrant(phenotypeId, id)
    const matching = character.traits.filter((entry) => entry.traitId === id)
    if (!grant || matching.length !== 1 || !matching[0].active || matching[0].attainedTp !== grant.tp
      || phenotypeGrantedTraitPoints(character, matching[0]) !== grant.tp) errors.push(`Completed Clan Stage 0 is missing the required Phenotype Trait ${id}.`)
  }
  return errors
}
