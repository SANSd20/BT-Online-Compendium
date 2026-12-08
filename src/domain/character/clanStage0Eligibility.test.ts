import { describe, expect, it } from 'vitest'
import { evaluateClanStage0Eligibility } from './clanStage0Eligibility'

const base = { category: 'homeworld-clan' as const, clanId: 'star-adder' as const, caste: 'warrior' as const, phenotypeId: 'phenotype.mechwarrior' as const, warriorIdentity: 'warrior-other' as const }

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
    const result = evaluateClanStage0Eligibility({ category: 'invading-clan', clanId: 'snow-raven', caste: 'warrior', phenotypeId: 'phenotype.aerospace', warriorIdentity: 'aerospace-warrior' })
    expect(result.status).toBe('eligible')
    expect(result.classifications.mechanics).toBe('supported')
  })
})
