import { HOMEWORLD_CLAN_PACKAGES, type ClanSubAffiliationAward } from './clanPackages'
import { INVADING_CLAN_PACKAGES } from './invadingClanPackages'
import type { ClanCasteId, HomeworldClanId, InvadingClanId } from './clanIdentity'
import { POINT_BUY_SKILLS } from '../pointBuy/catalog'
import { resolveClanDestination, type ClanDestinationResolution } from './clanDestinations'
import { validateOpenSkillSubject } from '../skillFields/openSkillSubjects'
import { VARIABLE_SKILL_DOMAINS } from '../skillFields/variableSkillDomains'

const CASTE_CHOICES = {
  scientist: [{ id: 'scientist.interest', skillId: 'skill.interest', xp: 10 }, { id: 'scientist.science', skillId: 'skill.science', xp: 15 }],
  technician: [{ id: 'technician.interest', skillId: 'skill.interest', xp: 15 }, { id: 'technician.technician', skillId: 'skill.technician', xp: 15 }],
  merchant: [{ id: 'merchant.protocol', skillId: 'skill.protocol', xp: 10 }],
  laborer: [{ id: 'laborer.career', skillId: 'skill.career', xp: 15 }, { id: 'laborer.interest', skillId: 'skill.interest', xp: 10 }],
  warrior: [],
} as const

export function clanCasteChoices(caste: ClanCasteId) {
  return Object.hasOwn(CASTE_CHOICES, caste) ? CASTE_CHOICES[caste] : []
}

export function homeworldChoiceIds(clanId: HomeworldClanId | InvadingClanId): string[] {
  const pkg = HOMEWORLD_CLAN_PACKAGES.find((entry) => entry.identity.id === clanId)
  const ids = (pkg?.choices ?? []).flatMap(({ id, kind }) => {
    if (kind === 'attribute-allocation') return [`${id}.positive`, `${id}.negative`]
    if (kind === 'multi-skill') return [`${id}.one`, `${id}.two`]
    return [id]
  })
  for (const award of pkg?.fixedAwards ?? []) {
    if (award.subject.endsWith('/Any') || award.subject === 'Language/Secondary') ids.push(award.id)
  }
  return ids
}

export function clanStage0ChoiceOwners(category: 'invading-clan' | 'homeworld-clan', clanId: HomeworldClanId | InvadingClanId, caste: ClanCasteId) {
  const clan = category === 'homeworld-clan'
    ? homeworldChoiceIds(clanId)
    : INVADING_CLAN_PACKAGES.find((entry) => entry.identity.id === clanId)?.choices.map(({ id }) => id) ?? []
  return { clan, caste: clanCasteChoices(caste).map(({ id }) => id) }
}

export function choicesForPackage(ids: readonly string[], choices: Readonly<Record<string, string>> = {}) {
  return Object.fromEntries(ids.filter((id) => Object.hasOwn(choices, id)).map((id) => [id, choices[id]]))
}

export function resolveClanCasteSubject(skillId: string, value: string) {
  const { subject, error } = validateOpenSkillSubject(value)
  if (error || subject.toLowerCase() === 'any') throw new Error(`Choose a concrete subject for ${skillId}.`)
  if (skillId === 'skill.technician' && !VARIABLE_SKILL_DOMAINS.technician.options.includes(subject)) {
    throw new Error('Choose a canonical Technician subskill.')
  }
  return subject
}

function matchesHomeworldOption(option: string, value: string) {
  return option === value || (option.endsWith('/Any') && value.startsWith(option.slice(0, -3)))
}

function destinationKey(destination: ClanDestinationResolution, includeSubject: boolean) {
  return JSON.stringify([destination.canonicalId, includeSubject ? destination.subject?.toLowerCase() : undefined])
}

export function resolveHomeworldChoices(clanId: HomeworldClanId, caste: ClanCasteId | undefined, choices: Readonly<Record<string, string>> = {}, completeness: 'required' | 'supplied' = 'required') {
  const pkg = HOMEWORLD_CLAN_PACKAGES.find((entry) => entry.identity.id === clanId)!
  const ids = homeworldChoiceIds(clanId)
  for (const id of Object.keys(choices)) {
    if (!ids.includes(id)) throw new Error(`Unknown Homeworld Clan choice: ${id}`)
  }
  const activeIds = completeness === 'required' ? ids : ids.filter((id) => Object.hasOwn(choices, id))
  const resolved = activeIds.map((id) => {
    const value = Object.hasOwn(choices, id) ? choices[id]?.trim() : undefined
    if (!value) throw new Error(`Required Homeworld Clan choice is unresolved: ${id}`)
    const definition = pkg.choices.find((choice) => choice.id === id || id.startsWith(`${choice.id}.`))
    const template = pkg.fixedAwards.find((award) => award.id === id)
    if (definition?.kind === 'language') {
      if (!definition.allowedSubjects.includes(value)) throw new Error(`Invalid Homeworld Clan language choice for ${id}: ${value}`)
      if (value === 'Goliath Scorpion Battle Language' && caste !== 'warrior') throw new Error('Goliath Scorpion Battle Language requires the Warrior caste.')
      return { id, value, language: value as 'Russian' | 'Goliath Scorpion Battle Language', source: definition.source }
    }
    const kind: ClanSubAffiliationAward['kind'] = definition?.kind === 'attribute-allocation' ? 'attribute' : definition?.kind === 'trait' ? 'trait' : 'skill'
    const subject = kind === 'attribute' ? value.toUpperCase() : value
    if (kind === 'attribute' && subject === 'WIL') throw new Error('Invalid Fire Mandrill variable Attribute: WIL is reserved for the fixed award.')
    const destination = resolveClanDestination(subject)
    if (id === 'cloud-cobra.other-skill') {
      const withoutSpecialty = subject.replace(/\s*\([^()]+\)$/, '')
      const [name, parameter] = withoutSpecialty.split('/').map((part) => part.trim().replace(/\s+/g, ' ').toLowerCase())
      const fixedProtocol = pkg.fixedAwards.find((award) => award.id === 'cloud-cobra.protocol')!
      const fixed = resolveClanDestination(fixedProtocol.subject)
      if (destinationKey(destination, true) === destinationKey(fixed, true)
        || (name === 'protocol' && parameter === fixed.subject?.toLowerCase())) {
        throw new Error('Distinct destinations are required for Cloud Cobra: the other Skill cannot repeat fixed Protocol/Cloud Cobra.')
      }
      if (withoutSpecialty !== subject) throw new Error('Cloud Cobra other Skill must select a Skill or Subskill without a specialty.')
      if (destination.status === 'UNSUPPORTED_DESTINATION' && POINT_BUY_SKILLS.some((skill) =>
        skill.displayName.toLowerCase() === name)) {
        throw new Error(`Cloud Cobra other Skill is governed and unsupported by the current resolver: ${value}`)
      }
    }
    const allowed = template ? [template.subject === 'Language/Secondary' ? 'Language/Secondary/Any' : template.subject] : definition?.allowedSubjects ?? []
    const family = destination.family
    const validFamily = kind === 'attribute' ? destination.canonicalId?.startsWith('attribute.') : kind === 'skill' ? family === 'skill' || family === 'language' : family === 'trait'
    const validOption = kind === 'attribute' || allowed.some((option) => matchesHomeworldOption(option, subject))
      || (allowed.includes('domain.supported-skills') && family === 'skill')
    if (validOption && (destination.status === 'SUPPORTED_GOVERNED_CHOICE' || (kind === 'trait' && subject.startsWith('Natural Aptitude/')))) {
      throw new Error(`Homeworld Clan choice is governed and unsupported: ${id}: ${value}`)
    }
    if (!validFamily || !validOption || destination.status !== 'SUPPORTED_CONCRETE') throw new Error(`Invalid Homeworld Clan choice for ${id}: ${value}`)
    const xp = kind === 'attribute' ? id.endsWith('.positive') ? 75 : -20 : (template ?? definition)!.xp
    const source = (template ?? definition)!.source
    return { id, value, source, award: { id, kind, subject, xp, source }, destination }
  })
  const used = new Set<string>()
  for (const choice of resolved) {
    if (!choice.destination) continue
    const key = destinationKey(choice.destination, clanId !== 'fire-mandrill')
    if (used.has(key)) throw new Error(`Distinct destinations are required for ${clanId}: ${choice.id}`)
    used.add(key)
  }
  return resolved
}
