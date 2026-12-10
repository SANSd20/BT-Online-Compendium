import { describe, expect, it } from 'vitest'
import { clanStage0ChoiceOwners, resolveHomeworldChoices } from './clanChoiceOwnership'
import { evaluateClanStage0Eligibility } from './clanStage0Eligibility'

const fireMandrill = {
  'fire-mandrill.attributes.positive': 'DEX',
  'fire-mandrill.attributes.negative': 'CHA',
  'fire-mandrill.trait': 'Exceptional Attribute/INT',
  'fire-mandrill.skills.one': 'Tactics/Infantry',
  'fire-mandrill.skills.two': 'Perception',
  'fire-mandrill.secondary-language': 'Language/Secondary/Japanese',
}

describe('Clan Stage 0 package-owned choices', () => {
  it.each([
    ['cloud-cobra', ['cloud-cobra.other-skill', 'cloud-cobra.theology']],
    ['coyote', ['coyote.trait', 'coyote.survival']],
    ['fire-mandrill', Object.keys(fireMandrill)],
    ['steel-viper', ['steel-viper.survival']],
    ['ice-hellion', []],
    ['blood-spirit', []],
  ] as const)('discovers all %s choices independently of caste', (id, clan) => {
    expect(clanStage0ChoiceOwners('homeworld-clan', id, 'scientist')).toEqual({
      clan, caste: ['scientist.interest', 'scientist.science'],
    })
  })

  it.each([
    ['ghost-bear', ['ghost-bear.art']],
    ['wolf', ['wolf.skills.one', 'wolf.skills.two']],
  ] as const)('discovers and validates the standalone %s contract', (clanId, ids) => {
    const request = { category: 'invading-clan', clanId, caste: 'warrior', birthOrigin: 'freeborn', warriorIdentity: 'warrior-other', phenotypeId: 'phenotype.normal-human' } as const
    expect(clanStage0ChoiceOwners(request.category, clanId, request.caste).clan).toEqual(ids)
    expect(evaluateClanStage0Eligibility(request).status).toBe('incomplete')
    expect(evaluateClanStage0Eligibility({ ...request, choices: Object.fromEntries(ids.map((id) => [id, 'Swimming'])) }).status).toBe('invalid')
  })

  it('rejects use of the same canonical Theology destination in both Cloud Cobra slots', () => {
    expect(() => resolveHomeworldChoices('cloud-cobra', 'scientist', {
      'cloud-cobra.theology': 'Interest/Theology/Clan   Faith',
      'cloud-cobra.other-skill': 'Interest/Theology/Clan Faith',
    })).toThrow('Distinct destinations')
  })

  it('enforces concrete Survival subjects and gates governed Coyote Traits', () => {
    expect(() => resolveHomeworldChoices('coyote', 'technician', { 'coyote.trait': 'Custom Vehicle', 'coyote.survival': 'Swimming' })).toThrow('Invalid Homeworld Clan choice')
    expect(() => resolveHomeworldChoices('coyote', 'technician', { 'coyote.trait': 'Natural Aptitude/Computers', 'coyote.survival': 'Survival/Arctic' })).toThrow('governed')
  })

  it('resolves Fire Mandrill specializations, signed awards and individual language', () => {
    const resolved = resolveHomeworldChoices('fire-mandrill', 'warrior', fireMandrill)
    expect(resolved.map(({ award }) => award?.xp)).toEqual([75, -20, 150, 10, 10, 20])
    expect(resolved).toContainEqual(expect.objectContaining({ destination: expect.objectContaining({ canonicalId: 'skill.tactics', subject: 'Infantry' }) }))
  })

  it.each([
    ['fire-mandrill.attributes.positive', 'WIL', 'reserved for the fixed award'],
    ['fire-mandrill.attributes.negative', ' wil ', 'reserved for the fixed award'],
    ['fire-mandrill.attributes.negative', 'dex', 'Distinct destinations'],
    ['fire-mandrill.skills.two', 'Tactics/Air', 'Distinct destinations'],
    ['fire-mandrill.skills.two', 'Swimming', 'Invalid Homeworld Clan choice'],
    ['fire-mandrill.secondary-language', 'Negotiation', 'Invalid Homeworld Clan choice'],
  ])('rejects %s = %s', (id, value, message) => {
    expect(() => resolveHomeworldChoices('fire-mandrill', 'warrior', { ...fireMandrill, [id]: value })).toThrow(message)
  })
})
