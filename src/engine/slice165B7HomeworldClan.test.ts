import { describe, expect, it } from 'vitest'
import { clanIdentityState, clanCasteState, clanBirthOriginState } from '../domain/character/clanIdentity'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { buildLifeModuleTransaction, commitLifeModuleTransaction, createLifeModuleCharacter, validateLifeModuleTransaction } from './lifeModuleEngine'

function fixture() {
  const value = createLifeModuleCharacter('B7 fixture')
  value.clanIdentity = clanIdentityState()
  value.clanCaste = clanCasteState('warrior')
  value.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'fixture-clan' })
  const generic = buildLifeModuleTransaction(value, [{ kind: 'grant-clan-package', awardId: 'stage0.homeworld-clan', packageId: 'homeworld-clan' }])
  validateLifeModuleTransaction(generic)
  return commitLifeModuleTransaction(generic)
}

describe('Alpha Slice 165-B7 atomic Homeworld Clan packages', () => {
  it.each(['blood-spirit', 'ice-hellion'] as const)('commits the complete %s fixed package once', (clanId) => {
    const base = fixture()
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-homeworld-clan-package', clanId }])
    validateLifeModuleTransaction(transaction)
    expect(transaction.status).toBe('validated')
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanSubAffiliationId).toBe(clanId)
    expect(committed.clanPackageHistory).toHaveLength(1)
    expect(committed.clanPackageHistory?.[0].awards.length).toBeGreaterThan(0)
    expect(committed.lifeModuleHistory.at(-1)?.costXp).toBe(0)
  })

  it('does not mutate the base state or create history when duplicate commitment fails', () => {
    const base = fixture()
    const first = buildLifeModuleTransaction(base, [{ kind: 'grant-homeworld-clan-package', clanId: 'blood-spirit' }])
    validateLifeModuleTransaction(first)
    const committed = commitLifeModuleTransaction(first)
    const before = structuredClone(committed)
    const duplicate = buildLifeModuleTransaction(committed, [{ kind: 'grant-homeworld-clan-package', clanId: 'ice-hellion' }])
    expect(duplicate.status).toBe('failed')
    expect(duplicate.prospectiveState).toBeNull()
    expect(duplicate.baseState).toEqual(before)
  })

  it('rejects choice-bearing Homeworld packages without approximating their governed choices', () => {
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-homeworld-clan-package', clanId: 'star-adder' }])
    expect(transaction.status).toBe('failed')
    expect(transaction.prospectiveState).toBeNull()
  })


  it('commits Blood Spirit Exceptional Attribute to the canonical Trait identity and WIL parameter', () => {
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-homeworld-clan-package', clanId: 'blood-spirit' }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    const trait = committed.traits.find((entry) => entry.traitId === 'trait.exceptional-attribute')
    expect(trait).toMatchObject({ accumulatedXp: 200, attainedTp: 2, active: true, parameters: { attribute: 'WIL' } })
    expect(trait?.sourceAwards).toContainEqual(expect.objectContaining({ xp: 200 }))
    expect(committed.traits.some((entry) => entry.traitId === 'trait.exceptional-attribute/wil')).toBe(false)
    expect(committed.clanPackageHistory?.[0].awards).toContainEqual(expect.objectContaining({ id: 'blood-spirit.exceptional-wil', amount: 200 }))

    const encoded = encodeCharacter(committed)
    expect(() => decodeCharacter(encoded, { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0')
    const restored: typeof committed = JSON.parse(encoded).character
    expect(restored.traits.find((entry) => entry.traitId === 'trait.exceptional-attribute')).toEqual(trait)
    expect(restored.clanPackageHistory).toEqual(committed.clanPackageHistory)
  })

  it('commits Ice Hellion Arctic Survival to the canonical Skill address and preserves Homeworld accumulation', () => {
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-homeworld-clan-package', clanId: 'ice-hellion' }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    const survival = committed.skills.find((entry) => entry.address.skillId === 'skill.survival' && entry.address.parameter?.value === 'Arctic')
    expect(survival).toMatchObject({ accumulatedXp: 10, address: { skillId: 'skill.survival', parameter: { kind: 'subskill', value: 'Arctic' } } })
    expect(survival?.sourceAwards).toContainEqual(expect.objectContaining({ xp: 10 }))
    expect(committed.skills.some((entry) => entry.address.skillId === 'skill.survival/arctic')).toBe(false)
    expect(committed.skills.find((entry) => entry.address.skillId === 'skill.interest' && entry.address.parameter?.value === 'Clan Remembrance')).toMatchObject({ accumulatedXp: 40, sourceAwards: [{ xp: 25 }, { xp: 15 }] })
    expect(committed.clanPackageHistory?.[0].awards).toContainEqual(expect.objectContaining({ id: 'ice-hellion.survival', amount: 10 }))

    const encoded = encodeCharacter(committed)
    expect(() => decodeCharacter(encoded, { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0')
    const restored: typeof committed = JSON.parse(encoded).character
    expect(restored.skills.find((entry) => entry.address.skillId === 'skill.survival' && entry.address.parameter?.value === 'Arctic')).toEqual(survival)
    expect(restored.clanPackageHistory).toEqual(committed.clanPackageHistory)
  })

  it.each([
    ['coyote', { 'coyote.trait': 'Custom Vehicle', 'coyote.survival': 'Survival/Arctic' }],
    ['fire-mandrill', { 'fire-mandrill.attributes.positive': 'DEX', 'fire-mandrill.attributes.negative': 'CHA', 'fire-mandrill.trait': 'Combat Sense', 'fire-mandrill.skills.one': 'Leadership', 'fire-mandrill.skills.two': 'Perception', 'fire-mandrill.secondary-language': 'Language/Secondary/Japanese' }],
    ['star-adder', { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' }],
    ['steel-viper', { 'steel-viper.survival': 'Survival/Arctic' }],
  ] as const)('commits source-supported %s choices atomically and retains their serialized history', (clanId, choices) => {
    const base = fixture()
    if (clanId === 'steel-viper') {
      base.clanBirthOrigin = clanBirthOriginState('trueborn')
      base.phenotypeId = 'phenotype.mechwarrior'
    }
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-homeworld-clan-package', clanId, choices }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanSubAffiliationId).toBe(clanId)
    expect(committed.clanPackageHistory?.[0].choices.length).toBeGreaterThan(0)
    const encoded = encodeCharacter(committed)
    expect(() => decodeCharacter(encoded, { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0')
    expect(JSON.parse(encoded).character.clanPackageHistory).toEqual(committed.clanPackageHistory)
  })

  it.each([
    ['cloud-cobra', { 'cloud-cobra.theology': 'Interest/Theology/Clan Theology', 'cloud-cobra.other-skill': 'Negotiation' }],
    ['goliath-scorpion', { 'goliath-scorpion.trait': 'Exceptional Attribute/INT', 'goliath-scorpion.language': 'Goliath Scorpion Battle Language' }],
  ] as const)('commits %s through its bounded destination contract', (clanId, choices) => {
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-homeworld-clan-package', clanId, choices }])
    validateLifeModuleTransaction(transaction)
    expect(transaction.status).toBe('validated')
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanSubAffiliationId).toBe(clanId)
    const encoded = encodeCharacter(committed)
    expect(() => decodeCharacter(encoded, { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0')
    expect(JSON.parse(encoded).character.clanPackageHistory).toEqual(committed.clanPackageHistory)
  })

  it('requires Goliath Scorpion Battle Language to use the Warrior caste and persists no invented XP award', () => {
    const nonWarrior = fixture(); nonWarrior.clanCaste = clanCasteState('scientist')
    const invalid = buildLifeModuleTransaction(nonWarrior, [{ kind: 'grant-homeworld-clan-package', clanId: 'goliath-scorpion', choices: { 'goliath-scorpion.trait': 'Exceptional Attribute/INT', 'goliath-scorpion.language': 'Goliath Scorpion Battle Language' } }])
    expect(invalid.status).toBe('failed')
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-homeworld-clan-package', clanId: 'goliath-scorpion', choices: { 'goliath-scorpion.trait': 'Exceptional Attribute/INT', 'goliath-scorpion.language': 'Goliath Scorpion Battle Language' } }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanLanguageSelections).toEqual([expect.objectContaining({ language: 'Goliath Scorpion Battle Language' })])
    expect(committed.skills.some((entry) => entry.address.skillId === 'skill.language' && entry.address.parameter?.value === 'Goliath Scorpion Battle Language')).toBe(false)
    expect(committed.clanPackageHistory?.[0].choices).toContainEqual(expect.objectContaining({ choiceType: 'language' }))
    const encoded = encodeCharacter(committed)
    expect(() => decodeCharacter(encoded, { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0')
    expect(JSON.parse(encoded).character.clanLanguageSelections).toEqual(committed.clanLanguageSelections)
  })

  it.each([undefined, 'freeborn'] as const)('rejects Steel Viper Warrior origin %s atomically', (origin) => {
    const base = fixture()
    if (origin) base.clanBirthOrigin = clanBirthOriginState(origin)
    const original = structuredClone(base)
    const transaction = buildLifeModuleTransaction(base, [{
      kind: 'grant-homeworld-clan-package', clanId: 'steel-viper', choices: { 'steel-viper.survival': 'Survival/Arctic' },
    }])
    expect(transaction.status).toBe('failed')
    expect(transaction.errors.map(({ message }) => message).join(' ')).toContain('require explicit Trueborn')
    expect(transaction.prospectiveState).toBeNull()
    expect(base).toEqual(original)
  })
})
