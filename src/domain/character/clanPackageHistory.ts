import type { LifeModuleDestination } from '../lifeModules/model'
import { resolveHomeworldChoices } from './clanChoiceOwnership'
import type { SourceCitation } from '../rules/model'
import { isClanSubAffiliationId, isInvadingClanId, type ClanCasteId, type HomeworldClanId, type ClanSubAffiliationId } from './clanIdentity'
import { resolveInvadingClanPackage } from './invadingClanPackages'
import { HOMEWORLD_CLAN_PACKAGES } from './clanPackages'
import { resolveClanDestination } from './clanDestinations'

export type ClanHistoryAwardType = 'attribute-xp' | 'trait-xp' | 'skill-xp' | 'conditional'
export type ClanHistoryStatus = 'committed'

export interface ClanHistoryAward {
  id: string
  type: ClanHistoryAwardType
  destination: string
  subject?: string
  amount: number
  packageId: string
  source: SourceCitation
  condition?: { id: string; applies: boolean; branch?: string }
}

export interface ClanHistoryChoice {
  id: string
  option: string
  resolvedDestination: string
  awardId: string
  packageId: string
  source: SourceCitation
  choiceType?: 'language'
}

export interface ClanPackageHistoryRecord {
  version: 1
  transactionId: string
  characterId: string
  clanId: ClanSubAffiliationId
  parentAffiliationId: 'affiliation.clan'
  parentPackageId?: 'invading-clan'
  packageId: string
  status: ClanHistoryStatus
  awards: ClanHistoryAward[]
  choices: ClanHistoryChoice[]
  source: SourceCitation
  committedAt: string
}

export function clanPackageHistoryPackageId(clanId: ClanSubAffiliationId): string {
  return `stage0.clan-sub-affiliation.${clanId}`
}

export function invadingClanHistoryEntries(resolved: ReturnType<typeof resolveInvadingClanPackage>) {
  const { pkg, awards, selected } = resolved
  const packageId = clanPackageHistoryPackageId(pkg.identity.id)
  const source = pkg.identity.source
  const historyAwards: ClanHistoryAward[] = awards.map(({ id, xp, destination }) => ({
    id, amount: xp, packageId, source: { ...source },
    type: destination.type === 'attribute' ? 'attribute-xp' : destination.type === 'trait' ? 'trait-xp' : 'skill-xp',
    destination: destination.type === 'attribute' ? destination.attributeId : destination.displayName,
  }))
  const historyChoices: ClanHistoryChoice[] = selected.map(({ id }) => {
    const destination = historyAwards.find((award) => award.id === id)!.destination
    return { id, option: destination, resolvedDestination: destination, awardId: id, packageId, source: { ...source } }
  })
  return { packageId, source, awards: historyAwards, choices: historyChoices }
}

function sameSource(actual: SourceCitation | undefined, expected: SourceCitation): boolean {
  return actual?.sourceId === expected.sourceId && actual.edition === expected.edition
    && actual.page === expected.page && actual.ruleId === expected.ruleId
}

function validateInvadingClanHistory(record: ClanPackageHistoryRecord, path: string): string[] {
  if (!isInvadingClanId(record.clanId)) return []
  const issues: string[] = []
  try {
    const choices = record.choices ?? []
    const awards = record.awards ?? []
    const expected = invadingClanHistoryEntries(resolveInvadingClanPackage(record.clanId, Object.fromEntries(choices.map(({ id, option }) => [id, option]))))
    if (record.parentPackageId !== 'invading-clan' || !sameSource(record.source, expected.source)) {
      issues.push(`${path} has an invalid Invading Clan parent package or printed-row provenance.`)
    }
    if (awards.length !== expected.awards.length || expected.awards.some((award) => {
      const actual = awards.find((entry) => entry.id === award.id)
      return !actual || actual.type !== award.type || actual.amount !== award.amount || actual.destination !== award.destination
        || actual.packageId !== award.packageId || !sameSource(actual.source, award.source)
    })) issues.push(`${path} does not match the source-defined Invading Clan awards.`)
    if (choices.length !== expected.choices.length || expected.choices.some((choice) => {
      const actual = choices.find((entry) => entry.id === choice.id)
      return !actual || actual.choiceType !== undefined || actual.option !== choice.option
        || actual.resolvedDestination !== choice.resolvedDestination || actual.awardId !== choice.awardId
        || actual.packageId !== choice.packageId || !sameSource(actual.source, choice.source)
    })) issues.push(`${path} does not match the consumed Invading Clan choices.`)
  } catch {
    issues.push(`${path} has invalid or incomplete Invading Clan choices.`)
  }
  return issues
}

export function validateClanPackageHistory(
  history: readonly ClanPackageHistoryRecord[] | undefined,
  characterId?: string,
): string[] {
  if (!history) return []
  const issues: string[] = []
  const transactionIds = new Set<string>()
  const awardIds = new Set<string>()
  const packageIds = new Set<string>()
  for (const [index, record] of history.entries()) {
    const path = `clanPackageHistory.${index}`
    if (record.version !== 1 || record.status !== 'committed' || !record.transactionId || !record.characterId || !record.committedAt) issues.push(`${path} has an invalid commitment identity or status.`)
    if (characterId !== undefined && record.characterId !== characterId) issues.push(`${path} belongs to a different character.`)
    if (!isClanSubAffiliationId(record.clanId) || record.parentAffiliationId !== 'affiliation.clan') issues.push(`${path} has an invalid Clan identity or parent affiliation.`)
    const expectedPackageId = isClanSubAffiliationId(record.clanId) ? clanPackageHistoryPackageId(record.clanId) : ''
    if (record.packageId !== expectedPackageId || packageIds.has(record.packageId)) issues.push(`${path} has a duplicate or invalid package identity.`)
    packageIds.add(record.packageId)
    if (transactionIds.has(record.transactionId)) issues.push(`${path} duplicates transaction identity ${record.transactionId}.`)
    transactionIds.add(record.transactionId)
    if (!record.source?.sourceId) issues.push(`${path} is missing source provenance.`)
    if (isInvadingClanId(record.clanId)) {
      issues.push(...validateInvadingClanHistory(record, path))
      continue
    }
    const catalog = HOMEWORLD_CLAN_PACKAGES.find((pkg) => pkg.identity.id === record.clanId)
    for (const [awardIndex, award] of (record.awards ?? []).entries()) {
      const awardPath = `${path}.awards.${awardIndex}`
      if (!award.id || awardIds.has(award.id)) issues.push(`${awardPath} has a duplicate award identity.`)
      awardIds.add(award.id)
      if (!['attribute-xp', 'trait-xp', 'skill-xp', 'conditional'].includes(award.type) || !Number.isInteger(award.amount) || award.amount === 0 || award.packageId !== record.packageId || !award.source?.sourceId) issues.push(`${awardPath} has an invalid award shape, signed amount, package, or provenance.`)
      if (award.type !== 'conditional') {
        const resolved = resolveClanDestination(award.destination)
        if (resolved.status === 'UNSUPPORTED_DESTINATION' || resolved.status === 'SOURCE_AMBIGUITY') issues.push(`${awardPath} has an unsupported destination.`)
      }
      if (catalog && !catalog.fixedAwards.some((item) => item.id === award.id) && !catalog.choices.some((item) => item.id === award.id || award.id.startsWith(`${item.id}.`))) issues.push(`${awardPath} is not defined by the selected package.`)
      if (award.type === 'conditional' && (!award.condition?.id || typeof award.condition.applies !== 'boolean')) issues.push(`${awardPath} is missing its condition identity.`)
    }
    const choiceIds = new Set<string>()
    for (const [choiceIndex, choice] of (record.choices ?? []).entries()) {
      const choicePath = `${path}.choices.${choiceIndex}`
      if (!choice.id || choiceIds.has(choice.id) || !choice.option || !choice.awardId || choice.packageId !== record.packageId || !choice.source?.sourceId) issues.push(`${choicePath} has missing, duplicate, stale, or inconsistent choice provenance.`)
      choiceIds.add(choice.id)
      const resolved = choice.choiceType === 'language' ? undefined : resolveClanDestination(choice.resolvedDestination)
      if (resolved && (resolved.status === 'UNSUPPORTED_DESTINATION' || resolved.status === 'SOURCE_AMBIGUITY')) issues.push(`${choicePath} has an unsupported resolved destination.`)
      if (!choice.choiceType && !record.awards.some((award) => award.id === choice.awardId && award.packageId === record.packageId)) issues.push(`${choicePath} references an unknown award identity.`)
      if (choice.choiceType === 'language' && !catalog?.choices.some((item) => item.id === choice.id && item.kind === 'language')) issues.push(`${choicePath} references an invalid language choice.`)
    }
  }
  const specificPackages = history.filter((record) => record.clanId && record.packageId)
  if (specificPackages.length > 1) {
    const homeworldOnly = specificPackages.every((record) => !isInvadingClanId(record.clanId))
    issues.push(homeworldOnly
      ? 'Only one specific Homeworld Clan package may be committed per character.'
      : 'Only one specific Clan package may be committed per character.')
  }
  return issues
}

export function isValidClanPackageHistory(history: readonly ClanPackageHistoryRecord[] | undefined, characterId?: string): boolean {
  return validateClanPackageHistory(history, characterId).length === 0
}

export function resolveHomeworldClanHistory(clanId: HomeworldClanId, caste: ClanCasteId | undefined, selections: Readonly<Record<string, string>> | undefined) {
  const pkg = HOMEWORLD_CLAN_PACKAGES.find((entry) => entry.identity.id === clanId)!
  const choices = resolveHomeworldChoices(clanId, caste, selections)
  const resolvedAwards = [...pkg.fixedAwards.filter((award) => !choices.some((choice) => choice.id === award.id)),
    ...choices.flatMap((choice) => choice.award ? [choice.award] : [])]
  const destinations = resolvedAwards.map((award) => {
    const resolved = resolveClanDestination(award.subject)
    if (resolved.status !== 'SUPPORTED_CONCRETE' || !resolved.canonicalId) throw new Error(`Specific Clan package award has an unresolved destination: ${award.subject}`)
    const destination: LifeModuleDestination = award.kind === 'attribute' && resolved.canonicalId.startsWith('attribute.')
      ? { type: 'attribute', attributeId: resolved.canonicalId.slice('attribute.'.length).toUpperCase() }
      : award.kind === 'trait' && resolved.family === 'trait'
        ? {
            type: 'trait', traitId: resolved.canonicalId, displayName: award.subject,
            parameters: resolved.subject
              ? resolved.canonicalId === 'trait.compulsion'
                ? { compulsion: resolved.subject }
                : resolved.canonicalId === 'trait.exceptional-attribute'
                  ? { attribute: resolved.subject }
                  : { subject: resolved.subject }
              : {},
          }
        : award.kind === 'skill' && (resolved.family === 'skill' || resolved.family === 'language')
          ? { type: 'skill', address: { skillId: resolved.canonicalId, ...(resolved.subject ? { parameter: { kind: 'subskill', value: resolved.subject } } : {}) }, displayName: award.subject }
          : (() => { throw new Error(`Specific Clan package award destination type does not match ${award.kind}: ${award.subject}`) })()
    return { destination, xp: award.xp }
  })
  const packageId = clanPackageHistoryPackageId(clanId)
  const history: Pick<ClanPackageHistoryRecord, 'awards' | 'choices' | 'source'> = { awards: resolvedAwards.map((award) => ({ id: award.id, type: award.kind === 'attribute' ? 'attribute-xp' : award.kind === 'trait' ? 'trait-xp' : 'skill-xp', destination: award.subject, amount: award.xp, packageId, source: { ...award.source } })), choices: choices.map((choice) => ({ id: choice.id, option: choice.value, resolvedDestination: choice.award?.subject ?? choice.value, awardId: choice.id, packageId, source: { ...(choice.award?.source ?? choice.source) }, ...(choice.language ? { choiceType: 'language' as const } : {}) })), source: { ...pkg.identity.source } }
  return { pkg, choices, destinations, packageId, history }
}
