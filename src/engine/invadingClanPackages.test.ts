import { describe, expect, it } from 'vitest'
import { clanIdentityState, type InvadingClanId } from '../domain/character/clanIdentity'
import { INVADING_CLAN_PACKAGES } from '../domain/character/invadingClanPackages'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { applyClanStage0Affiliation, applyUniversalStage0, buildLifeModuleTransaction, commitLifeModuleTransaction, createLifeModuleCharacter, previewClanStage0, validateLifeModuleTransaction } from './lifeModuleEngine'

const CASES = [
  ['diamond-shark', {}, { STR: -45, INT: 25, EDG: -50, Connections: 25, Equipped: 25, Wealth: 30, Negotiation: 20, Perception: 10, 'Protocol/Diamond Shark': 10 }],
  ['ghost-bear', { 'ghost-bear.art': 'Art/Painting' }, { STR: 25, BOD: 25, "Compulsion/Hate Hell's Horses": -25, 'Exceptional Attribute/STR': 50, 'Slow Learner': -50, 'Art/Painting': 10, 'Protocol/Ghost Bear': 10, 'Streetwise/Rasalhague': 5 }],
  ['hells-horses', {}, { STR: 25, BOD: 25, 'Compulsion/Hate Ghost Bears': -25, Introvert: -30, 'Melee Weapons': 10, 'Navigation/Ground': 15, "Protocol/Hell's Horses": 15, 'Survival/Desert': 15 }],
  ['jade-falcon', {}, { WIL: 25, 'Compulsion/Falcon Pride': -75, 'Compulsion/Hate Steel Vipers': -50, Reputation: 100, Acting: 10, 'Martial Arts': 15, 'Protocol/Jade Falcon': 15, 'Survival/Forests': 10 }],
  ['nova-cat', {}, { EDG: 120, 'Enemy/The Clans': -100, 'Enemy/Draconis Combine': -50, Equipped: 50, Reputation: -100, 'Sixth Sense': 100, 'Interest/Nova Cat Vision Quest': 10, 'Language/Japanese': 5, 'Protocol/Draconis Combine': 5, 'Protocol/Nova Cat': 10 }],
  ['snow-raven', {}, { INT: 20, 'Compulsion/Raven Pride': -50, Connections: 50, Negotiation: 10, 'Protocol/Snow Raven': 10, 'Zero-G Operations': 10 }],
  ['wolf', { 'wolf.skills.one': 'Interest/Clan History', 'wolf.skills.two': 'Strategy' }, { INT: 25, WIL: 25, 'Compulsion/Wolf Pride': -50, Equipped: 50, Enemy: -100, Reputation: 70, 'Protocol/Wolf': 10, 'Interest/Clan History': 10, Strategy: 10 }],
] as const

describe('R2E unified Invading package matrix', () => {
  it.each(CASES)('preserves every signed %s individual award', (clanId, choices, awards) => {
    const base = createLifeModuleCharacter('Unified Invading matrix')
    const original = structuredClone(base)
    const request = { category: 'invading-clan', clanId, caste: 'warrior', warriorIdentity: 'warrior-other', birthOrigin: 'freeborn', phenotypeId: 'phenotype.normal-human', choices } as const
    const preview = previewClanStage0(base, request)
    expect(preview.errors).toEqual([])
    const committed = applyClanStage0Affiliation(base, request)
    const history = committed.clanPackageHistory![0]
    expect(history).toMatchObject({ clanId, parentPackageId: 'invading-clan', source: { page: 69 } })
    expect(Object.fromEntries(history.awards.map(({ destination, amount }) => [destination, amount]))).toEqual(awards)
    expect(preview.prospectiveState?.clanPackageHistory?.[0].awards).toEqual(history.awards)
    expect(preview.prospectiveState?.clanPackageHistory?.[0].choices).toEqual(history.choices)
    expect(history.choices.map(({ id }) => id)).toEqual(Object.keys(choices))
    expect(committed.lifeModuleHistory.map(({ costXp }) => costXp)).toEqual([850, 75, 0, 0])
    expect(committed.creation.lifeModules?.moduleXp).toMatchObject({ spent: 925, remaining: 4075 })
    expect(committed.skills.find(({ address }) => address.skillId === 'skill.language' && address.parameter?.value === 'English')).toMatchObject({
      accumulatedXp: 40, sourceAwards: [expect.objectContaining({ xp: 20 }), expect.objectContaining({ xp: 20 })],
    })
    expect(committed.clanFieldAptitude).toBeUndefined()
    expect(committed.traits.filter(({ traitId }) => ['trait.g-tolerance', 'trait.glass-jaw', 'trait.toughness'].includes(traitId))).toEqual([])
    expect(decodeCharacter(encodeCharacter(committed), { allowInternalClanRecord: true })).toEqual(committed)
    expect(() => applyClanStage0Affiliation(committed, request)).toThrow('already committed')
    expect(base).toEqual(original)
  })
})

function foundation() {
  const character = createLifeModuleCharacter('Invading Clan disposable')
  character.clanIdentity = clanIdentityState()
  character.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'fixture-clan' })
  return character
}
function parent(category: 'invading-clan' | 'homeworld-clan' = 'invading-clan') {
  const base = applyUniversalStage0(foundation(), `stage0.clan.${category}`)
  return commitLifeModuleTransaction(validateLifeModuleTransaction(buildLifeModuleTransaction(base, [
    { kind: 'grant-clan-package', packageId: category, awardId: `stage0.${category}` },
  ])))
}
function transaction(base: ReturnType<typeof foundation>, clanId: InvadingClanId, choices: Record<string, string> = {}) {
  return buildLifeModuleTransaction(base, [{ kind: 'grant-invading-clan-package', clanId, choices }])
}
function expectAtomicFailure(base: ReturnType<typeof foundation>, clanId: InvadingClanId, choices: Record<string, string>, message: string) {
  const before = structuredClone(base)
  const txn = transaction(base, clanId, choices)
  expect(txn.status).toBe('failed')
  expect(txn.errors[0].message).toContain(message)
  expect(txn.prospectiveState).toBeNull()
  expect(() => commitLifeModuleTransaction(txn)).toThrow()
  expect(txn.baseState).toEqual(before)
  expect(base).toEqual(before)
}

describe('R2B standalone Invading Clan packages', () => {
  it('has precisely the seven canonical identities and page 69 package definitions', () => {
    expect(INVADING_CLAN_PACKAGES.map((pkg) => pkg.identity.id)).toEqual(CASES.map(([id]) => id))
    for (const pkg of INVADING_CLAN_PACKAGES) {
      expect(pkg.moduleCostXp).toBe(0)
      expect(pkg.identity).toMatchObject({ category: 'invading-clan', parentAffiliationId: 'affiliation.clan', source: { page: 69 } })
    }
  })

  it.each(CASES)('commits the exact signed awards for %s', (clanId, choices, expected) => {
    const base = parent()
    const before = structuredClone(base)
    const txn = validateLifeModuleTransaction(transaction(base, clanId, choices))
    expect(txn.errors).toEqual([])
    const committed = commitLifeModuleTransaction(txn)
    expect(base).toEqual(before)
    expect(committed.clanSubAffiliationId).toBe(clanId)
    expect(committed.creation.lifeModules?.moduleXp).toEqual(base.creation.lifeModules?.moduleXp)
    expect(committed.creation.lifeModules?.moduleXp.spent).toBe(925)
    const module = committed.lifeModuleHistory.at(-1)!
    const history = committed.clanPackageHistory![0]
    expect(module).toMatchObject({ moduleId: `stage0.clan-sub-affiliation.${clanId}`, costXp: 0, source: { page: 69 } })
    expect(history).toMatchObject({ clanId, parentAffiliationId: 'affiliation.clan', parentPackageId: 'invading-clan', packageId: module.moduleId, source: module.source })
    expect(history.awards).toHaveLength(Object.keys(expected).length)
    expect(Object.fromEntries(history.awards.map(({ destination, amount }) => [destination, amount]))).toEqual(expected)
    expect(history.awards.every((award) => award.packageId === module.moduleId && award.source.page === 69)).toBe(true)
    expect(Object.fromEntries(history.choices.map(({ id, option }) => [id, option]))).toEqual(choices)
    for (const choice of history.choices) {
      expect(choice).toMatchObject({ packageId: module.moduleId, source: module.source })
      expect(history.awards).toContainEqual(expect.objectContaining({ id: choice.awardId, destination: choice.resolvedDestination, amount: 10 }))
    }
    const provenanceId = module.provenanceIds[0]
    expect(committed.provenance.find((entry) => entry.id === provenanceId)?.source).toEqual(module.source)
    const ledger = [
      ...committed.attributes.map((entry) => [entry.attributeId, entry.sourceAwards] as const),
      ...committed.traits.map((entry) => [entry.displayName, entry.sourceAwards] as const),
      ...committed.skills.map((entry) => [entry.displayName, entry.sourceAwards] as const),
    ].flatMap(([name, awards]) => awards.filter((award) => award.provenanceId === provenanceId).map((award) => [name, award.xp]))
    expect(ledger).toHaveLength(Object.keys(expected).length)
    expect(Object.fromEntries(ledger)).toEqual(expected)
    const json = encodeCharacter(committed)
    expect(() => decodeCharacter(json)).toThrow('Clan character import is not enabled')
    expect(() => decodeCharacter(json, { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0 requires canonical')
    expect(JSON.parse(json).character).toEqual(committed)
    expectAtomicFailure(committed, clanId, choices, 'already exists')
  })

  it('preserves canonical Art and Exceptional Attribute/STR destinations', () => {
    const committed = commitLifeModuleTransaction(validateLifeModuleTransaction(transaction(parent(), 'ghost-bear', { 'ghost-bear.art': 'Art/  Oil   Painting  ' })))
    expect(committed.skills).toContainEqual(expect.objectContaining({ address: { skillId: 'skill.art', parameter: { kind: 'subskill', value: 'Oil Painting' } }, accumulatedXp: 10 }))
    expect(committed.traits).toContainEqual(expect.objectContaining({ traitId: 'trait.exceptional-attribute', parameters: { attribute: 'STR' }, accumulatedXp: 50 }))
  })

  it('keeps Nova Cat Japanese separate from the two Universal English grants', () => {
    const committed = commitLifeModuleTransaction(validateLifeModuleTransaction(transaction(parent(), 'nova-cat')))
    expect(committed.creation.lifeModules?.affiliationLanguage).toBe('English')
    expect(committed.skills.filter((skill) => skill.address.skillId === 'skill.language').map((skill) => ({
      language: skill.address.parameter?.value, xp: skill.accumulatedXp, awards: skill.sourceAwards.map(({ xp }) => xp),
    }))).toEqual([{ language: 'English', xp: 40, awards: [20, 20] }, { language: 'Japanese', xp: 5, awards: [5] }])
  })

  it.each([
    [{}, 'Required Invading Clan choice'],
    [{ 'ghost-bear.art': 'Art/Any' }, 'Invalid Invading Clan choice'],
    [{ 'ghost-bear.art': 'Interest/Painting' }, 'Invalid Invading Clan choice'],
    [{ 'ghost-bear.art': 'Art/Watercolor/Painting' }, 'Slash characters'],
    [{ 'ghost-bear.art': 'Art/Painting', 'scientist.interest': 'History' }, 'Unknown Invading Clan choice'],
  ] as [Record<string, string>, string][])('rejects incomplete, invalid, or foreign Ghost Bear choices %j', (choices, message) => {
    expectAtomicFailure(parent(), 'ghost-bear', choices, message)
  })

  it.each([
    [{ 'wolf.skills.one': 'Leadership' }, 'Required Invading Clan choice'],
    [{ 'wolf.skills.one': 'Leadership', 'wolf.skills.two': 'Leadership' }, 'two distinct listed Skills'],
    [{ 'wolf.skills.one': 'Interest/History', 'wolf.skills.two': 'Interest/Physics' }, 'two distinct listed Skills'],
    [{ 'wolf.skills.one': 'Interest/Any', 'wolf.skills.two': 'Leadership' }, 'Invalid Invading Clan choice'],
    [{ 'wolf.skills.one': 'Swimming', 'wolf.skills.two': 'Leadership' }, 'Invalid Invading Clan choice'],
    [{ 'wolf.skills.one': 'Leadership', 'wolf.skills.two': 'Negotiation', 'wolf.skills.three': 'Strategy' }, 'Unknown Invading Clan choice'],
  ] as [Record<string, string>, string][])('rejects incomplete, invalid, duplicate or extra Wolf choices %j', (choices, message) => {
    expectAtomicFailure(parent(), 'wolf', choices, message)
  })

  it('requires the Invading parent and rejects an existing identity-only record', () => {
    expectAtomicFailure(foundation(), 'diamond-shark', {}, 'committed generic Invading Clan package')
    expectAtomicFailure(parent('homeworld-clan'), 'diamond-shark', {}, 'committed generic Invading Clan package')
    const base = parent()
    base.clanSubAffiliationId = 'diamond-shark'
    expect(() => decodeCharacter(encodeCharacter(base), { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0 requires canonical')
    expect(base.clanPackageHistory).toBeUndefined()
    expectAtomicFailure(base, 'diamond-shark', {}, 'cannot be reapplied or backfilled')
  })

  it('rolls back earlier prospective awards if a second operation tries a different package', () => {
    const base = parent()
    const before = structuredClone(base)
    const txn = buildLifeModuleTransaction(base, [
      { kind: 'grant-invading-clan-package', clanId: 'diamond-shark' },
      { kind: 'grant-invading-clan-package', clanId: 'nova-cat' },
    ])
    expect(txn.status).toBe('failed')
    expect(txn.errors[0].message).toContain('already exists')
    expect(txn.prospectiveState).toBeNull()
    expect(base).toEqual(before)
  })

  it('rejects tampered Invading award history on internal restore', () => {
    const committed = commitLifeModuleTransaction(validateLifeModuleTransaction(transaction(parent(), 'diamond-shark')))
    const altered = structuredClone(committed)
    altered.clanPackageHistory![0].awards[0].amount = 45
    expect(() => decodeCharacter(encodeCharacter(altered), { allowInternalClanRecord: true })).toThrow('source-defined Invading Clan awards')
  })
})
