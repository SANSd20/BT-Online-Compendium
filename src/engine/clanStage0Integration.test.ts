import { describe, expect, it } from 'vitest'
import type { CharacterDefinition } from '../domain/character/model'
import { attributeLegality } from '../domain/character/attributeLegality'
import { getOptimizationPreview } from '../domain/lifeModules/finalReview'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { validateCharacter } from '../validation/validateCharacter'
import { clanIdentityState } from '../domain/character/clanIdentity'
import { applyClanStage0Affiliation, createLifeModuleCharacter, previewClanStage0, type ClanStage0Request } from './lifeModuleEngine'

const freeborn = { birthOrigin: 'freeborn', phenotypeId: 'phenotype.normal-human' } as const
const warriorOther = { ...freeborn, caste: 'warrior', warriorIdentity: 'warrior-other' } as const
const homeworld = { ...warriorOther, category: 'homeworld-clan' } as const

function mechanics(character: CharacterDefinition) {
  const ids = new Map<string, string>()
  return JSON.parse(JSON.stringify(character, (_, value: unknown) => {
    if (typeof value !== 'string') return value
    if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return '<timestamp>'
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)) return value
    if (!ids.has(value)) ids.set(value, `<id-${ids.size}>`)
    return ids.get(value)
  }))
}

function commitWithParity(request: ClanStage0Request) {
  const base = createLifeModuleCharacter('R2E integration matrix')
  const original = structuredClone(base)
  const first = previewClanStage0(base, request)
  expect(first.errors).toEqual([])
  expect(first.status).toBe('validated')
  const committed = applyClanStage0Affiliation(base, request)
  const expected = mechanics(committed)
  expect(mechanics(first.prospectiveState!)).toEqual(expected)
  expect(mechanics(previewClanStage0(base, request).prospectiveState!)).toEqual(expected)
  expect(decodeCharacter(encodeCharacter(committed), { allowInternalClanRecord: true })).toEqual(committed)
  expect(() => decodeCharacter(encodeCharacter(committed))).toThrow()
  expect(committed.clanBirthOrigin?.id).toBe(request.birthOrigin)
  expect(committed.phenotypeId).toBe(request.phenotypeId)
  expect(committed.clanSubAffiliationId).toBe(request.clanId)
  expect(committed.clanCaste?.id).toBe(request.caste)
  expect(committed.lifeModuleHistory.map(({ costXp }) => costXp)).toEqual([
    850, request.category === 'homeworld-clan' ? 50 : 75, 0, 0,
  ])
  expect(base).toEqual(original)
  return committed
}

describe('R2E unified Homeworld and caste routes', () => {
  const cases = [
    [{ ...homeworld, clanId: 'blood-spirit' }, 'blood-spirit.bod', 25],
    [{ ...homeworld, clanId: 'cloud-cobra', caste: 'merchant', warriorIdentity: undefined, choices: { 'cloud-cobra.theology': 'Interest/Theology/Clan Theology', 'cloud-cobra.other-skill': 'Negotiation', 'merchant.protocol': 'Clan History' } }, 'cloud-cobra.theology', 20],
    [{ ...homeworld, clanId: 'coyote', caste: 'technician', warriorIdentity: undefined, choices: { 'coyote.trait': 'Custom Vehicle', 'coyote.survival': 'Survival/Arctic', 'technician.interest': 'Engineering', 'technician.technician': 'Mechanical' } }, 'coyote.survival', 10],
    [{ ...homeworld, clanId: 'fire-mandrill', choices: { 'fire-mandrill.attributes.positive': 'DEX', 'fire-mandrill.attributes.negative': 'CHA', 'fire-mandrill.trait': 'Combat Sense', 'fire-mandrill.skills.one': 'Leadership', 'fire-mandrill.skills.two': 'Perception', 'fire-mandrill.secondary-language': 'Language/Secondary/Japanese' } }, 'fire-mandrill.attributes.negative', -20],
    [{ ...homeworld, clanId: 'goliath-scorpion', choices: { 'goliath-scorpion.trait': 'Exceptional Attribute/INT', 'goliath-scorpion.language': 'Goliath Scorpion Battle Language' } }, 'goliath-scorpion.trait', 100],
    [{ ...homeworld, clanId: 'ice-hellion', caste: 'laborer', warriorIdentity: undefined, choices: { 'laborer.career': 'Carpentry', 'laborer.interest': 'History' } }, 'ice-hellion.survival', 10],
    [{ ...homeworld, clanId: 'star-adder', caste: 'scientist', warriorIdentity: undefined, choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance', 'scientist.interest': 'History', 'scientist.science': 'Physics' } }, 'star-adder.compulsion', -60],
    [{ ...homeworld, clanId: 'steel-viper', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', choices: { 'steel-viper.survival': 'Survival/Arctic' } }, 'steel-viper.survival', 20],
  ] as const satisfies ReadonlyArray<readonly [ClanStage0Request, string, number]>

  it.each(cases)('applies complete package history with signed award %s', (request, awardId, amount) => {
    const result = commitWithParity(request)
    const history = result.clanPackageHistory![0]
    expect(history.awards).toContainEqual(expect.objectContaining({ id: awardId, amount }))
    expect(result.skills.find(({ address }) => address.skillId === 'skill.language' && address.parameter?.value === 'English')?.accumulatedXp).toBe(40)
    const caste = result.lifeModuleHistory.at(-1)!
    for (const [id, value] of Object.entries('choices' in request ? request.choices : {})) {
      if (id.startsWith(`${request.caste}.`)) {
        expect(caste.notes?.some((note) => note.includes(id) && note.includes(value))).toBe(true)
        expect(history.choices.some((choice) => choice.id === id)).toBe(false)
      } else expect(history.choices.some((choice) => choice.id === id)).toBe(true)
    }
    if (request.clanId === 'fire-mandrill') {
      expect(result.skills.find(({ address }) => address.skillId === 'skill.language' && address.parameter?.value === 'Japanese')?.accumulatedXp).toBe(20)
    }
    if (request.clanId === 'goliath-scorpion') {
      expect(result.clanLanguageSelections?.[0]?.language).toBe('Goliath Scorpion Battle Language')
      expect(result.skills.some(({ address }) => address.parameter?.value === 'Goliath Scorpion Battle Language')).toBe(false)
    }
  })
})

describe('R2E unified Warrior and canonical Phenotype routes', () => {
  it.each([
    ['mechwarrior', 'mechwarrior', 'snow-raven', 'phenotype.mechwarrior'],
    ['elemental', 'elemental', 'hells-horses', 'phenotype.elemental'],
    ['elemental-advanced', 'elemental-advanced', 'hells-horses', 'phenotype.elemental'],
    ['elemental-advanced', 'elemental-advanced', 'ghost-bear', 'phenotype.elemental'],
    ['aerospace-warrior', 'aerospace-protomech', 'snow-raven', 'phenotype.aerospace'],
    ['aerospace-naval', 'aerospace-naval', 'snow-raven', 'phenotype.aerospace'],
  ] as const)('applies %s as %s for %s', (warriorIdentity, packageId, clanId, phenotypeId) => {
    const result = commitWithParity({
      category: 'invading-clan', clanId, caste: 'warrior', warriorIdentity, phenotypeId, birthOrigin: 'trueborn',
      choices: clanId === 'ghost-bear' ? { 'ghost-bear.art': 'Art/Painting' } : undefined,
    })
    expect(result.clanWarriorIdentity).toBe(warriorIdentity)
    expect(result.clanCastePackageId).toBe(packageId)
    expect(result.lifeModuleHistory.filter(({ moduleId }) => moduleId === `stage0.clan-package.${packageId}`)).toHaveLength(1)
    expect(result.clanFieldAptitude?.phenotypeId).toBe(phenotypeId)
    const boosts = phenotypeId === 'phenotype.aerospace' ? [['trait.g-tolerance', 1], ['trait.glass-jaw', -3]] :
      phenotypeId === 'phenotype.elemental' ? [['trait.toughness', 3]] : []
    for (const [traitId, attainedTp] of boosts) {
      expect(result.traits.filter((trait) => trait.traitId === traitId)).toEqual([
        expect.objectContaining({ attainedTp, active: true, accumulatedXp: 0, sourceAwards: [expect.objectContaining({ xp: 0 })] }),
      ])
      expect(getOptimizationPreview(result).some(({ destination }) => destination.targetId === traitId)).toBe(false)
    }
    const dex = attributeLegality(result, 'DEX')
    expect(dex.phenotypeModifier).toBe(phenotypeId === 'phenotype.elemental' ? -1 : phenotypeId === 'phenotype.aerospace' ? 2 : 1)
    expect(dex.effectiveMaximum).toBe(phenotypeId === 'phenotype.elemental' ? 7 : 9)
  })

  it.each([
    [{ category: 'homeworld-clan', clanId: 'snow-raven' }, 'does not belong'],
    [{ category: 'invading-clan', clanId: 'ghost-bear', warriorIdentity: 'aerospace-warrior', phenotypeId: 'phenotype.aerospace', birthOrigin: 'trueborn' }, 'cannot select the Aerospace Phenotype'],
    [{ category: 'invading-clan', clanId: 'ghost-bear', warriorIdentity: 'mechwarrior', phenotypeId: 'phenotype.mechwarrior', birthOrigin: 'trueborn' }, 'Fighter Pilot Field Aptitude'],
    [{ category: 'invading-clan', clanId: 'ghost-bear', warriorIdentity: 'elemental', phenotypeId: 'phenotype.elemental', birthOrigin: 'trueborn' }, 'Ghost Bear Elemental remains gated'],
    [{ clanId: 'ice-hellion', phenotypeId: 'phenotype.elemental', birthOrigin: 'trueborn' }, 'Warrior Other with Elemental'],
    [{ clanId: 'steel-viper' }, 'Steel Viper Warrior sub-castes require Trueborn'],
    [{ clanId: 'star-adder' }, 'star-adder.compulsion'],
    [{ clanId: 'coyote', choices: { 'coyote.trait': 'Natural Aptitude/Computers', 'coyote.survival': 'Survival/Arctic' } }, 'governed and unsupported'],
  ] as const satisfies ReadonlyArray<readonly [Partial<ClanStage0Request>, string]>)('rejects gated or incomplete request %s', (overrides, reason) => {
    const base = createLifeModuleCharacter('R2E rejected transaction')
    const original = structuredClone(base)
    const request = { ...homeworld, ...overrides }
    expect(() => previewClanStage0(base, request)).toThrow(reason)
    expect(() => applyClanStage0Affiliation(base, request)).toThrow(reason)
    expect(base).toEqual(original)
  })

  it('rejects a legacy identity-only record without granting its individual package', () => {
    const legacy = createLifeModuleCharacter('Legacy Invading identity')
    legacy.clanIdentity = clanIdentityState()
    legacy.clanSubAffiliationId = 'snow-raven'
    const original = structuredClone(legacy)
    expect(() => decodeCharacter(encodeCharacter(legacy), { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0 requires canonical')
    expect(legacy).toEqual(original)
    expect(validateCharacter(legacy).issues).toContainEqual(expect.objectContaining({ id: 'clan.sub-affiliation.identity-only', severity: 'warning' }))
    expect(() => applyClanStage0Affiliation(legacy, { ...warriorOther, category: 'invading-clan', clanId: 'snow-raven' })).toThrow('cannot be reapplied or backfilled')
  })
})
