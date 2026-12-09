import { describe, expect, it } from 'vitest'
import { clanBirthOriginState, clanIdentityState } from '../domain/character/clanIdentity'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { createLifeModuleCharacter, applyClanStage0Affiliation, buildClanStage0Transaction, previewClanStage0 } from './lifeModuleEngine'

describe('CL0-E1 unified Clan Stage 0 transaction', () => {
  it('blocks an incomplete unified Invading commitment without changing the base character', () => {
    const character = createLifeModuleCharacter('Clan transaction')
    const original = structuredClone(character)
    expect(() => applyClanStage0Affiliation(character, { category: 'invading-clan', clanId: 'wolf', caste: 'warrior', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other', choices: { 'wolf.skills.one': 'Leadership', 'wolf.skills.two': 'Strategy' } })).toThrow('R2E is required')
    expect(character).toEqual(original)
  })

  it('previews a Homeworld request without mutating the original character', () => {
    const character = createLifeModuleCharacter('Preview')
    const before = structuredClone(character)
    const preview = previewClanStage0(character, { category: 'homeworld-clan', clanId: 'star-adder', caste: 'warrior', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other', choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' } })
    expect(preview.status).toBe('validated')
    expect(preview.prospectiveState?.clanSubAffiliationId).toBe('star-adder')
    expect(character).toEqual(before)
    expect(preview.prospectiveState?.clanPackageHistory?.[0]?.source.page).toBe(70)
  })

  it('rejects ProtoMech through the accepted CL0-D exception without partial state', () => {
    const character = createLifeModuleCharacter('ProtoMech')
    const transaction = buildClanStage0Transaction(character, { category: 'invading-clan', clanId: 'ghost-bear', caste: 'warrior', phenotypeId: 'phenotype.aerospace', warriorIdentity: 'protomech-warrior' })
    expect(transaction.status).toBe('failed')
    expect(transaction.prospectiveState).toBeNull()
    expect(transaction.baseState).toEqual(character)
    expect(transaction.errors.some((error) => error.message.includes('Glass Jaw'))).toBe(true)
  })

  it('rejects a duplicate Clan foundation before applying a second package', () => {
    const character = createLifeModuleCharacter('Duplicate')
    character.clanIdentity = clanIdentityState()
    character.clanAffiliationPackageId = 'invading-clan'
    expect(() => buildClanStage0Transaction(character, { category: 'invading-clan', clanId: 'wolf', caste: 'warrior', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other' })).toThrow('already committed')
  })

  it('round-trips the unified committed Clan state through the internal persistence contract', () => {
    const committed = applyClanStage0Affiliation(createLifeModuleCharacter('Round trip'), { category: 'homeworld-clan', clanId: 'star-adder', caste: 'warrior', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other', choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' } })
    const restored = decodeCharacter(encodeCharacter(committed), { allowInternalClanRecord: true })
    expect(restored.clanIdentity).toEqual(committed.clanIdentity)
    expect(restored.clanCaste).toEqual(committed.clanCaste)
    expect(restored.clanWarriorIdentity).toBe(committed.clanWarriorIdentity)
    expect(restored.clanBirthOrigin).toEqual(clanBirthOriginState('trueborn'))
    expect(restored.phenotypeId).toBe('phenotype.mechwarrior')
    expect(restored.clanPackageHistory).toEqual(committed.clanPackageHistory)
  })

  it('consumes established origin, rejects conflicts and keeps the new Warrior routes gated', () => {
    const character = createLifeModuleCharacter('Origin reconciliation')
    const request = { category: 'homeworld-clan', clanId: 'star-adder', caste: 'warrior', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other', choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' } } as const
    expect(() => previewClanStage0(character, request)).toThrow('birth origin is required')
    character.clanBirthOrigin = clanBirthOriginState('trueborn')
    const original = structuredClone(character)
    expect(previewClanStage0(character, request).prospectiveState?.clanBirthOrigin).toEqual(original.clanBirthOrigin)
    expect(() => applyClanStage0Affiliation(character, { ...request, birthOrigin: 'freeborn' })).toThrow('conflicts with established character state')
    expect(() => applyClanStage0Affiliation(character, { ...request, warriorIdentity: 'mechwarrior' })).toThrow('R2E is required')
    expect(character).toEqual(original)
  })

  it('applies Scientist and Star Adder choices under their respective package owners', () => {
    const character = createLifeModuleCharacter('Mixed owners')
    const before = structuredClone(character)
    const request = {
      category: 'homeworld-clan', clanId: 'star-adder', caste: 'scientist', birthOrigin: 'freeborn', phenotypeId: 'phenotype.normal-human',
      choices: { 'scientist.interest': 'Clan History', 'scientist.science': 'Physics', 'star-adder.compulsion': 'Compulsion/Burrock Forever!' },
    } as const
    const preview = previewClanStage0(character, request)
    expect(preview.status).toBe('validated')
    const committed = applyClanStage0Affiliation(character, request)
    const history = committed.clanPackageHistory![0]
    expect(history.choices.map(({ id }) => id)).toEqual(['star-adder.compulsion'])
    expect(history.awards).toContainEqual(expect.objectContaining({ id: 'star-adder.compulsion', amount: -60, source: expect.objectContaining({ page: 70 }) }))
    expect(committed.skills).toContainEqual(expect.objectContaining({ address: { skillId: 'skill.science', parameter: { kind: 'subskill', value: 'Physics' } }, accumulatedXp: 15 }))
    expect(preview.prospectiveState?.clanPackageHistory?.[0].choices).toEqual(history.choices)
    expect(decodeCharacter(encodeCharacter(committed), { allowInternalClanRecord: true }).clanPackageHistory).toEqual(committed.clanPackageHistory)
    expect(() => applyClanStage0Affiliation(character, { ...request, choices: { ...request.choices, 'merchant.protocol': 'Clan' } })).toThrow('active Clan Stage 0 package')
    expect(character).toEqual(before)
  })
})
