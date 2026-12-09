import { CLAN_CASTE_IDS, CLAN_WARRIOR_IDENTITY_IDS, HOMEWORLD_CLAN_IDS, INVADING_CLAN_IDS, isClanWarriorIdentity, isHomeworldClanId, isInvadingClanId, type ClanBirthOrigin, type ClanCasteId, type ClanWarriorIdentity, type HomeworldClanId, type InvadingClanId } from './clanIdentity'
import { clanCasteChoices, clanStage0ChoiceOwners, choicesForPackage, resolveClanCasteSubject, resolveHomeworldChoices } from './clanChoiceOwnership'
import { resolveInvadingClanPackage } from './invadingClanPackages'
import { clanWarriorEligibility } from './clanWarriorEligibility'
import { getPhenotypeDefinition, phenotypeTraitGrant, type PhenotypeId } from './phenotypes'

export interface ClanStage0EligibilityRequest {
  category: 'invading-clan' | 'homeworld-clan'
  clanId: HomeworldClanId | InvadingClanId
  caste: ClanCasteId
  phenotypeId: PhenotypeId
  birthOrigin?: ClanBirthOrigin
  warriorIdentity?: ClanWarriorIdentity
  choices?: Record<string, string>
}

export type ClanStage0OverallStatus = 'eligible' | 'incomplete' | 'invalid' | 'mechanically-unsupported' | 'unresolved-chronology-dependency'
export type ClanSupportClassification = 'recognized' | 'supported' | 'incomplete' | 'unsupported' | 'unresolved'

export interface ClanStage0SupportClassification {
  identity: ClanSupportClassification
  mechanics: ClanSupportClassification
  stage0Eligibility: ClanSupportClassification
  requiredChoices: ClanSupportClassification
  unifiedExecution: 'supported' | 'incomplete' | 'unsupported'
  stage0Completion: ClanSupportClassification
  publicAvailability: 'disabled'
  downstreamSupport: ClanSupportClassification
  characterReadiness: ClanSupportClassification
}

export interface ClanStage0EligibilityResult {
  status: ClanStage0OverallStatus
  classifications: ClanStage0SupportClassification
  reasons: string[]
  source: { sourceId: string; edition: string; page: number; ruleId: string }
}

const SOURCE = { sourceId: 'atow-core-corrected-third', edition: 'Corrected Third Printing', page: 63, ruleId: 'clan-stage-0-eligibility-contract' }

export function evaluateClanStage0Eligibility(request: ClanStage0EligibilityRequest): ClanStage0EligibilityResult {
  const reasons: string[] = []
  const classifications: ClanStage0SupportClassification = {
    identity: 'recognized', mechanics: 'supported', stage0Eligibility: 'supported', requiredChoices: 'supported',
    unifiedExecution: 'unsupported', stage0Completion: 'incomplete', publicAvailability: 'disabled', downstreamSupport: 'unsupported', characterReadiness: 'unsupported',
  }
  if ((request.category === 'homeworld-clan' && !isHomeworldClanId(request.clanId)) || (request.category === 'invading-clan' && !isInvadingClanId(request.clanId))) {
    classifications.stage0Eligibility = 'unsupported'; reasons.push('Clan identity does not belong to the requested parent category.')
  }
  if (!(CLAN_CASTE_IDS as readonly string[]).includes(request.caste)) { classifications.stage0Eligibility = 'unsupported'; reasons.push('Primary Clan caste is not canonical.') }
  const warrior = clanWarriorEligibility(request)
  if (request.warriorIdentity !== undefined && !isClanWarriorIdentity(request.warriorIdentity)) classifications.identity = 'unsupported'
  reasons.push(...warrior.invalid, ...warrior.gated)
  if (warrior.invalid.length || warrior.gated.length) classifications.stage0Eligibility = 'unsupported'
  if (warrior.gated.length && (!warrior.invalid.length || request.warriorIdentity === 'protomech-warrior')) classifications.mechanics = 'unsupported'
  const owners = clanStage0ChoiceOwners(request.category, request.clanId, request.caste)
  const ids = [...owners.clan, ...owners.caste]
  const choices = request.choices ?? {}
  const foreign = Object.keys(choices).filter((id) => !ids.includes(id))
  const malformed = ids.filter((id) => Object.hasOwn(choices, id) && typeof choices[id] !== 'string')
  const missing = ids.filter((id) => !Object.hasOwn(choices, id) || (typeof choices[id] === 'string' && !choices[id].trim()))
  if (foreign.length) {
    classifications.requiredChoices = 'unsupported'
    classifications.stage0Eligibility = 'unsupported'
    reasons.push(`Choices do not belong to an active Clan Stage 0 package: ${foreign.join(', ')}`)
  }
  if (malformed.length) {
    classifications.requiredChoices = 'unsupported'
    classifications.stage0Eligibility = 'unsupported'
    reasons.push(`Clan Stage 0 choices must be text: ${malformed.join(', ')}`)
  }
  if (missing.length) {
    if (classifications.requiredChoices === 'supported') classifications.requiredChoices = 'incomplete'
    if (classifications.stage0Eligibility === 'supported') classifications.stage0Eligibility = 'incomplete'
    reasons.push(`Required Stage 0 choices are unresolved: ${missing.join(', ')}`)
  }
  if (!missing.length && !foreign.length && classifications.stage0Eligibility === 'supported') {
    try {
      for (const { id, skillId } of clanCasteChoices(request.caste)) resolveClanCasteSubject(skillId, choices[id])
      const clanChoices = choicesForPackage(owners.clan, choices)
      if (request.category === 'homeworld-clan' && isHomeworldClanId(request.clanId)) resolveHomeworldChoices(request.clanId, request.caste, clanChoices)
      if (request.category === 'invading-clan' && isInvadingClanId(request.clanId)) resolveInvadingClanPackage(request.clanId, clanChoices)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      classifications.requiredChoices = 'unsupported'
      classifications.stage0Eligibility = 'unsupported'
      if (reason.includes('is governed')) classifications.mechanics = 'unsupported'
      reasons.push(reason)
    }
  }
  if (warrior.missingOrigin) {
    if (classifications.stage0Eligibility === 'supported') classifications.stage0Eligibility = 'incomplete'
    reasons.push('Explicit Trueborn or Freeborn birth origin is required.')
  }
  if (request.category === 'homeworld-clan') reasons.push('Service-era and downstream Clan training requirements are not Stage 0-resolvable without deferred chronology; preserved as a downstream dependency.')
  const phenotype = getPhenotypeDefinition(request.phenotypeId)
  if (phenotype?.clanOnly && (!phenotype.fieldAptitude || phenotype.bonusTraitIds.some((id) =>
    id !== `trait.${phenotype.fieldAptitude?.id}` && !phenotypeTraitGrant(phenotype.id, id)))) {
    classifications.mechanics = 'unsupported'
    classifications.stage0Eligibility = 'unsupported'
    reasons.push('The selected Phenotype has an effect without a supported Stage 0 representation.')
  }
  const status: ClanStage0OverallStatus = classifications.mechanics === 'unsupported' ? 'mechanically-unsupported' : classifications.stage0Eligibility === 'unsupported' ? 'invalid' : classifications.stage0Eligibility === 'incomplete' ? 'incomplete' : 'eligible'
  classifications.unifiedExecution = status === 'eligible' ? 'supported' : status === 'incomplete' ? 'incomplete' : 'unsupported'
  return { status, classifications, reasons, source: SOURCE }
}

export const CLAN_STAGE0_IDENTITY_COVERAGE = { invading: [...INVADING_CLAN_IDS], homeworld: [...HOMEWORLD_CLAN_IDS], castes: [...CLAN_CASTE_IDS], warriorIdentities: [...CLAN_WARRIOR_IDENTITY_IDS] } as const

