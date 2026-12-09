import type { CharacterDefinition, XpAward } from './model'
import { getLifeModule, UNIVERSAL_STAGE_0_ID } from '../lifeModules/catalog'

export function clanUniversalIntegrityIssue(character: CharacterDefinition, parentId: string, language: string): string | undefined {
  const module = getLifeModule(UNIVERSAL_STAGE_0_ID)
  const state = character.creation.lifeModules
  const histories = character.lifeModuleHistory.filter(({ moduleId }) => moduleId === module.id)
  const history = histories[0]
  const provenanceId = history?.provenanceIds[0]
  const provenance = character.provenance.find(({ id }) => id === provenanceId)
  const resolutions = state?.resolvedAwards.filter(({ moduleId }) => moduleId === module.id) ?? []
  const resolved = resolutions[0]
  const affiliation = module.awards.find((award) => award.kind === 'language-choice')
  if (!state || histories.length !== 1 || history.stage !== 0 || history.costXp !== module.costXp
    || state.selectedModuleIds.filter((id) => id === module.id).length !== 1
    || provenance?.kind !== 'published' || provenance.source?.sourceId !== module.source.sourceId
    || provenance.source?.edition !== module.source.edition || provenance.source?.page !== module.source.page
    || provenance.source?.ruleId !== module.source.ruleId
    || state.stage0AffiliationContext !== parentId || state.affiliationLanguage !== language
    || state.pendingAwards.some(({ moduleId }) => moduleId === module.id)
    || resolutions.length !== 1 || affiliation?.kind !== 'language-choice' || resolved.awardId !== affiliation.id
    || resolved.xp !== affiliation.xp || resolved.provenanceId !== provenanceId
    || resolved.destination.type !== 'skill' || resolved.destination.targetId !== 'skill.language'
    || resolved.destination.parameter?.kind !== 'subskill' || resolved.destination.parameter.value !== language) {
    return 'Established Universal Stage 0 language resolution is incompatible with the Clan parent or has invalid history or provenance.'
  }

  const skillAwards = (skillId: string, parameter?: { kind: string; value: string }) =>
    character.skills.filter(({ address }) => address.skillId === skillId
      && address.parameter?.kind === parameter?.kind && address.parameter?.value === parameter?.value)
      .flatMap(({ sourceAwards }) => sourceAwards)
  const matches = (awards: readonly XpAward[], expected: number[]) => {
    const owned = awards.filter((award) => award.provenanceId === provenanceId)
    return owned.length === expected.length && new Set(owned.map(({ id }) => id)).size === owned.length
      && owned.map(({ xp }) => xp).sort((a, b) => a - b).every((xp, index) => xp === expected[index])
  }

  for (const award of module.awards) {
    if (award.kind !== 'fixed') continue
    const destination = award.destination
    if (destination.type === 'attribute' && !matches(character.attributes
      .filter(({ attributeId }) => attributeId === destination.attributeId).flatMap(({ sourceAwards }) => sourceAwards), [award.xp])) {
      return 'Established Universal Stage 0 is missing a required Attribute contribution.'
    }
    if (destination.type === 'skill') {
      const { skillId, parameter } = destination.address
      const includesAffiliation = skillId === 'skill.language' && parameter?.value === language
      if (!matches(skillAwards(skillId, parameter), includesAffiliation ? [award.xp, affiliation.xp].sort((a, b) => a - b) : [award.xp])) {
        return 'Established Universal Stage 0 is missing required Skill contributions, including separate fixed and affiliation language awards.'
      }
    }
  }
  return undefined
}
