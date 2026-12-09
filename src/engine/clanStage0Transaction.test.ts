import { describe, expect, it } from 'vitest'
import { clanBirthOriginState, clanIdentityState } from '../domain/character/clanIdentity'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { createLifeModuleCharacter, applyClanStage0Affiliation, applyUniversalStage0, buildClanStage0Transaction, previewClanStage0 } from './lifeModuleEngine'

describe('CL0-E1 unified Clan Stage 0 transaction', () => {
  it('commits the individual Invading package instead of assigning identity alone', () => {
    const character = createLifeModuleCharacter('Clan transaction')
    const original = structuredClone(character)
    const committed = applyClanStage0Affiliation(character, { category: 'invading-clan', clanId: 'wolf', caste: 'warrior', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other', choices: { 'wolf.skills.one': 'Leadership', 'wolf.skills.two': 'Strategy' } })
    expect(committed.clanPackageHistory?.[0]).toMatchObject({ clanId: 'wolf', parentPackageId: 'invading-clan', status: 'committed' })
    expect(committed.clanPackageHistory?.[0].choices.map(({ id }) => id)).toEqual(['wolf.skills.one', 'wolf.skills.two'])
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

  it('consumes established origin, rejects conflicts and applies the MechWarrior route', () => {
    const character = createLifeModuleCharacter('Origin reconciliation')
    const request = { category: 'homeworld-clan', clanId: 'star-adder', caste: 'warrior', phenotypeId: 'phenotype.mechwarrior', warriorIdentity: 'warrior-other', choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' } } as const
    expect(() => previewClanStage0(character, request)).toThrow('birth origin is required')
    character.clanBirthOrigin = clanBirthOriginState('trueborn')
    const original = structuredClone(character)
    expect(previewClanStage0(character, request).prospectiveState?.clanBirthOrigin).toEqual(original.clanBirthOrigin)
    expect(() => applyClanStage0Affiliation(character, { ...request, birthOrigin: 'freeborn' })).toThrow('conflicts with established character state')
    expect(applyClanStage0Affiliation(character, { ...request, warriorIdentity: 'mechwarrior' })).toMatchObject({
      clanWarriorIdentity: 'mechwarrior', clanCastePackageId: 'mechwarrior', clanFieldAptitude: { id: 'field-aptitude.clan-mechwarrior' },
    })
    expect(character).toEqual(original)
  })

  it('reuses a resolved Universal award and rejects a conflicting context', () => {
    const base = applyUniversalStage0(createLifeModuleCharacter('Universal already resolved'), 'stage0.clan.homeworld-clan')
    const request = { category: 'homeworld-clan', clanId: 'ice-hellion', caste: 'warrior', birthOrigin: 'freeborn', warriorIdentity: 'warrior-other', phenotypeId: 'phenotype.normal-human' } as const
    const result = applyClanStage0Affiliation(base, request)
    expect(result.skills.find(({ address }) => address.skillId === 'skill.language')).toMatchObject({ accumulatedXp: 40 })
    expect(result.lifeModuleHistory.filter(({ moduleId }) => moduleId === 'stage0.universal-fixed-xp')).toHaveLength(1)
    expect(() => applyClanStage0Affiliation(base, { ...request, category: 'invading-clan', clanId: 'snow-raven' })).toThrow('context conflicts')
  })

  it('discards parent, individual and Warrior awards after a late Phenotype conflict', () => {
    const base = createLifeModuleCharacter('Conflicting pre-existing Trait')
    base.traits.push({ traitId: 'trait.glass-jaw', accumulatedXp: 0, attainedTp: null, active: false, parameters: {}, sourceAwards: [] })
    const before = structuredClone(base)
    const request = { category: 'invading-clan', clanId: 'snow-raven', caste: 'warrior', warriorIdentity: 'aerospace-warrior', phenotypeId: 'phenotype.aerospace', birthOrigin: 'trueborn' } as const
    const preview = previewClanStage0(base, request)
    expect(preview.status).toBe('failed')
    expect(preview.errors).toMatchObject([{ operationIndex: 3, message: 'Cannot apply the required Phenotype Trait safely: trait.glass-jaw.' }])
    expect(preview.prospectiveState).toBeNull()
    expect(() => applyClanStage0Affiliation(base, request)).toThrow('Only a validated Life Module transaction')
    expect(base).toEqual(before)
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
