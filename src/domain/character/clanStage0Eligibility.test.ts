import { describe, expect, it } from 'vitest'
import { evaluateClanStage0Eligibility } from './clanStage0Eligibility'
import { CLAN_WARRIOR_IDENTITY_IDS } from './clanIdentity'
import { PHENOTYPE_DEFINITIONS } from './phenotypes'

const base = { category: 'homeworld-clan' as const, clanId: 'star-adder' as const, caste: 'warrior' as const, birthOrigin: 'trueborn' as const, phenotypeId: 'phenotype.mechwarrior' as const, warriorIdentity: 'warrior-other' as const }

describe('CL0-E2 Clan Stage 0 eligibility contract', () => {
  it('separates recognition, Stage 0 support, public availability and readiness', () => {
    const result = evaluateClanStage0Eligibility({ ...base, choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' } })
    expect(result.status).toBe('eligible')
    expect(result.classifications).toMatchObject({ identity: 'recognized', mechanics: 'supported', stage0Eligibility: 'supported', requiredChoices: 'supported', stage0Completion: 'incomplete', publicAvailability: 'disabled', downstreamSupport: 'unsupported', characterReadiness: 'unsupported' })
    expect(result.reasons.join(' ')).toContain('Service-era')
  })
  it('classifies missing required choices as incomplete rather than unsupported', () => {
    const result = evaluateClanStage0Eligibility(base)
    expect(result.status).toBe('incomplete')
    expect(result.classifications.requiredChoices).toBe('incomplete')
  })
  it('preserves the ProtoMech exception as a mechanical gate', () => {
    const result = evaluateClanStage0Eligibility({ category: 'invading-clan', clanId: 'ghost-bear', caste: 'warrior', phenotypeId: 'phenotype.aerospace', warriorIdentity: 'protomech-warrior' })
    expect(result.status).toBe('mechanically-unsupported')
    expect(result.reasons.join(' ')).toContain('CL0-D-EX01')
  })
  it('keeps ordinary Aerospace Warrior support independent', () => {
    const result = evaluateClanStage0Eligibility({ category: 'invading-clan', clanId: 'snow-raven', caste: 'warrior', birthOrigin: 'trueborn', phenotypeId: 'phenotype.aerospace', warriorIdentity: 'aerospace-warrior' })
    expect(result.status).toBe('eligible')
    expect(result.classifications.mechanics).toBe('supported')
  })

  it.each([
    ['mechwarrior', 'phenotype.mechwarrior', 'snow-raven', 'eligible'],
    ['elemental', 'phenotype.elemental', 'hells-horses', 'eligible'],
    ['elemental-advanced', 'phenotype.elemental', 'hells-horses', 'eligible'],
    ['aerospace-warrior', 'phenotype.aerospace', 'snow-raven', 'eligible'],
    ['protomech-warrior', 'phenotype.aerospace', 'snow-raven', 'mechanically-unsupported'],
    ['aerospace-naval', 'phenotype.aerospace', 'snow-raven', 'eligible'],
    ['warrior-other', 'phenotype.elemental', 'snow-raven', 'mechanically-unsupported'],
  ] as const)('classifies %s without claiming unified execution', (warriorIdentity, phenotypeId, clanId, status) => {
    const result = evaluateClanStage0Eligibility({ category: 'invading-clan', clanId, caste: 'warrior', warriorIdentity, phenotypeId, birthOrigin: 'trueborn' })
    expect(result.status).toBe(status)
    expect(result.classifications.unifiedExecution).toBe(status === 'eligible' ? 'supported' : 'unsupported')
  })

  it('recognizes exactly seven Warrior identities and four canonical Phenotypes', () => {
    expect(CLAN_WARRIOR_IDENTITY_IDS).toHaveLength(7)
    expect(PHENOTYPE_DEFINITIONS.map(({ id }) => id)).toEqual(['phenotype.normal-human', 'phenotype.aerospace', 'phenotype.elemental', 'phenotype.mechwarrior'])
  })

  it('rejects Ghost Bear Aerospace before missing origin and Art can change eligibility', () => {
    const result = evaluateClanStage0Eligibility({ category: 'invading-clan', clanId: 'ghost-bear', caste: 'warrior', warriorIdentity: 'aerospace-warrior', phenotypeId: 'phenotype.aerospace' })
    expect(result.status).toBe('invalid')
    expect(result.classifications).toMatchObject({ stage0Eligibility: 'unsupported', requiredChoices: 'incomplete' })
    expect(result.reasons).toContain('Ghost Bear cannot select the Aerospace Phenotype (p. 69).')
  })

  it('gates the Ghost Bear MechWarrior Field Aptitude substitution and recognizes explicit Elemental-Advanced access', () => {
    const ghostBear = { category: 'invading-clan', clanId: 'ghost-bear', caste: 'warrior', birthOrigin: 'trueborn', choices: { 'ghost-bear.art': 'Art/Painting' } } as const
    const gated = evaluateClanStage0Eligibility({ ...ghostBear, warriorIdentity: 'mechwarrior', phenotypeId: 'phenotype.mechwarrior' })
    expect(gated.status).toBe('mechanically-unsupported')
    expect(gated.reasons.join(' ')).toContain('Fighter Pilot Field Aptitude substitution')
    expect(evaluateClanStage0Eligibility({ ...ghostBear, warriorIdentity: 'elemental-advanced', phenotypeId: 'phenotype.elemental' }).status).toBe('eligible')
  })

  it('requires Trueborn for Steel Viper Warrior but accepts a Freeborn Scientist with Normal Human', () => {
    const steel = { category: 'homeworld-clan', clanId: 'steel-viper', choices: { 'steel-viper.survival': 'Survival/Arctic' } } as const
    const warrior = { ...steel, caste: 'warrior', warriorIdentity: 'warrior-other', phenotypeId: 'phenotype.normal-human' } as const
    expect(evaluateClanStage0Eligibility(warrior).status).toBe('incomplete')
    expect(evaluateClanStage0Eligibility({ ...warrior, birthOrigin: 'freeborn' }).status).toBe('invalid')
    expect(evaluateClanStage0Eligibility({ ...warrior, birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior' }).status).toBe('eligible')
    expect(evaluateClanStage0Eligibility({
      ...steel, caste: 'scientist', birthOrigin: 'freeborn', phenotypeId: 'phenotype.normal-human',
      choices: { ...steel.choices, 'scientist.interest': 'Clan History', 'scientist.science': 'Physics' },
    }).status).toBe('eligible')
  })

  it('rejects an invalid origin and enforces initial caste and Phenotype restrictions', () => {
    const request = { ...base, choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance' } }
    // @ts-expect-error Simulate an untyped internal caller at runtime.
    expect(evaluateClanStage0Eligibility({ ...request, birthOrigin: 'unknown' }).status).toBe('invalid')
    expect(evaluateClanStage0Eligibility({ ...request, phenotypeId: 'phenotype.normal-human' }).status).toBe('invalid')
    expect(evaluateClanStage0Eligibility({ ...request, birthOrigin: 'freeborn' }).status).toBe('invalid')
    expect(evaluateClanStage0Eligibility({ ...request, caste: 'scientist', warriorIdentity: undefined }).reasons.join(' ')).toContain('begin life in the Warrior caste')
  })
})
