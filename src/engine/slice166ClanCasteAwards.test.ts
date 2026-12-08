import { describe, expect, it } from 'vitest'
import { clanCasteState, clanIdentityState } from '../domain/character/clanIdentity'
import { buildLifeModuleTransaction, commitLifeModuleTransaction, createLifeModuleCharacter, validateLifeModuleTransaction } from './lifeModuleEngine'

describe('CL0-D canonical Clan caste awards', () => {
  function fixture() {
    const character = createLifeModuleCharacter('Caste fixture')
    character.clanIdentity = clanIdentityState()
    character.clanCaste = clanCasteState('scientist')
    character.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'fixture-clan' })
    return character
  }

  it('commits Scientist caste fixed awards and required open Skills with page 71 provenance', () => {
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-clan-package', awardId: 'stage0.scientist', packageId: 'scientist', choices: { 'scientist.interest': 'Chemistry', 'scientist.science': 'Physics' } }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.attributes.find((entry) => entry.attributeId === 'STR')?.accumulatedXp).toBe(50)
    expect(committed.attributes.find((entry) => entry.attributeId === 'INT')?.accumulatedXp).toBe(200)
    expect(committed.skills.some((entry) => entry.address.skillId === 'skill.interest' && entry.address.parameter?.value === 'Chemistry')).toBe(true)
    expect(committed.skills.some((entry) => entry.address.skillId === 'skill.science' && entry.address.parameter?.value === 'Physics')).toBe(true)
    expect(committed.provenance.some((entry) => entry.source?.page === 71 && entry.source.ruleId === 'clan-castes')).toBe(true)
  })

  it('requires every open caste Skill destination and leaves the base unchanged on omission', () => {
    const base = fixture()
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.technician', packageId: 'technician', choices: { 'technician.interest': 'Engineering' } }])
    expect(transaction.status).toBe('failed')
    expect(transaction.prospectiveState).toBeNull()
    expect(transaction.baseState).toEqual(base)
  })

  it('keeps phenotype-dependent Warrior sub-caste packages gated', () => {
    const transaction = buildLifeModuleTransaction(fixture(), [{ kind: 'grant-clan-package', awardId: 'stage0.elemental', packageId: 'elemental' }])
    expect(transaction.status).toBe('failed')
    expect(transaction.prospectiveState).toBeNull()
  })
})
