import { CLAN_CASTE_IDS, CLAN_WARRIOR_IDENTITY_IDS, HOMEWORLD_CLAN_IDS, INVADING_CLAN_IDS, isHomeworldClanId, isInvadingClanId, type ClanCasteId, type ClanWarriorIdentity, type HomeworldClanId, type InvadingClanId } from './clanIdentity'
import { HOMEWORLD_CLAN_PACKAGES } from './clanPackages'

export interface ClanStage0EligibilityRequest {
  category: 'invading-clan' | 'homeworld-clan'
  clanId: HomeworldClanId | InvadingClanId
  caste: ClanCasteId
  phenotypeId: 'phenotype.aerospace' | 'phenotype.elemental' | 'phenotype.mechwarrior'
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
const SUPPORTED_PHENOTYPES = ['phenotype.aerospace', 'phenotype.elemental', 'phenotype.mechwarrior'] as const

function requiredChoiceIds(request: ClanStage0EligibilityRequest): string[] {
  const ids: string[] = []
  if (request.category === 'homeworld-clan') {
    const pkg = HOMEWORLD_CLAN_PACKAGES.find((entry) => entry.identity.id === request.clanId)
    for (const choice of pkg?.choices ?? []) {
      if (choice.kind === 'attribute-allocation') ids.push(`${choice.id}.positive`, `${choice.id}.negative`)
      else if (choice.kind === 'multi-skill') ids.push(`${choice.id}.one`, `${choice.id}.two`)
      else ids.push(choice.id)
    }
  }
  if (request.caste !== 'warrior') {
    const casteChoiceIds: Record<string, string[]> = {
      scientist: ['scientist.interest', 'scientist.science'], technician: ['technician.interest', 'technician.technician'],
      merchant: ['merchant.protocol'], laborer: ['laborer.career', 'laborer.interest'],
    }
    casteChoiceIds[request.caste]?.forEach((id) => ids.push(id))
  }
  return ids
}

export function evaluateClanStage0Eligibility(request: ClanStage0EligibilityRequest): ClanStage0EligibilityResult {
  const reasons: string[] = []
  const classifications: ClanStage0SupportClassification = {
    identity: 'recognized', mechanics: 'supported', stage0Eligibility: 'supported', requiredChoices: 'supported',
    stage0Completion: 'incomplete', publicAvailability: 'disabled', downstreamSupport: 'unsupported', characterReadiness: 'unsupported',
  }
  if ((request.category === 'homeworld-clan' && !isHomeworldClanId(request.clanId)) || (request.category === 'invading-clan' && !isInvadingClanId(request.clanId))) {
    classifications.stage0Eligibility = 'unsupported'; reasons.push('Clan identity does not belong to the requested parent category.')
  }
  if (!(CLAN_CASTE_IDS as readonly string[]).includes(request.caste)) { classifications.stage0Eligibility = 'unsupported'; reasons.push('Primary Clan caste is not canonical.') }
  if (!(SUPPORTED_PHENOTYPES as readonly string[]).includes(request.phenotypeId)) { classifications.stage0Eligibility = 'unsupported'; reasons.push('Phenotype is not a supported Clan Phenotype.') }
  if (request.caste === 'warrior') {
    if (!request.warriorIdentity || !(CLAN_WARRIOR_IDENTITY_IDS as readonly string[]).includes(request.warriorIdentity)) { classifications.stage0Eligibility = 'unsupported'; reasons.push('Warrior caste requires a canonical Warrior identity.') }
    if (request.warriorIdentity === 'protomech-warrior') { classifications.mechanics = 'unsupported'; classifications.stage0Eligibility = 'unsupported'; reasons.push('ProtoMech Warrior remains gated by CL0-D-EX01: Aerospace Phenotype Glass Jaw conflicts with Trueborn Sibko.') }
    if (request.warriorIdentity === 'aerospace-warrior' && request.phenotypeId !== 'phenotype.aerospace') { classifications.stage0Eligibility = 'unsupported'; reasons.push('Aerospace Warrior requires the Aerospace Phenotype.') }
    if (request.warriorIdentity === 'warrior-other' && request.phenotypeId === 'phenotype.elemental') { reasons.push('Warrior Other with Elemental Phenotype remains source-dependent; verify the published sub-caste relationship before activation.') }
  }
  const missing = requiredChoiceIds(request).filter((id) => !request.choices?.[id]?.trim())
  if (missing.length) { classifications.requiredChoices = 'incomplete'; classifications.stage0Eligibility = 'incomplete'; reasons.push(`Required Stage 0 choices are unresolved: ${missing.join(', ')}`) }
  if (request.category === 'homeworld-clan') reasons.push('Service-era and downstream Clan training requirements are not Stage 0-resolvable without deferred chronology; preserved as a downstream dependency.')
  if (classifications.stage0Eligibility === 'supported' && classifications.requiredChoices === 'supported') classifications.stage0Eligibility = 'supported'
  const status: ClanStage0OverallStatus = reasons.some((reason) => reason.startsWith('ProtoMech')) ? 'mechanically-unsupported' : classifications.stage0Eligibility === 'unsupported' ? 'invalid' : classifications.stage0Eligibility === 'incomplete' ? 'incomplete' : 'eligible'
  return { status, classifications, reasons, source: SOURCE }
}

export const CLAN_STAGE0_IDENTITY_COVERAGE = { invading: [...INVADING_CLAN_IDS], homeworld: [...HOMEWORLD_CLAN_IDS], castes: [...CLAN_CASTE_IDS], warriorIdentities: [...CLAN_WARRIOR_IDENTITY_IDS] } as const

