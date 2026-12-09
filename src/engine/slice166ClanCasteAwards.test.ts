import { describe, expect, it } from 'vitest'
import { clanBirthOriginState, clanCasteState, clanIdentityState } from '../domain/character/clanIdentity'
import { buildLifeModuleTransaction, commitLifeModuleTransaction, createLifeModuleCharacter, validateLifeModuleTransaction } from './lifeModuleEngine'

describe('CL0-D canonical Clan caste awards', () => {
  function fixture() {
    const character = createLifeModuleCharacter('Caste fixture')
    character.clanIdentity = clanIdentityState()
    character.clanCaste = clanCasteState('scientist')
    character.clanBirthOrigin = clanBirthOriginState('trueborn')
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

  it('commits Elemental only for Warrior + Elemental Phenotype', () => {
    const base = fixture()
    base.clanCaste = clanCasteState('warrior')
    base.phenotypeId = 'phenotype.elemental'
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.elemental', packageId: 'elemental' }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.attributes.find((entry) => entry.attributeId === 'BOD')?.accumulatedXp).toBe(225)
    expect(committed.skills.some((entry) => entry.address.skillId === 'skill.martial-arts')).toBe(true)
  })

  it('enforces Elemental-Advanced and Aerospace-Naval Clan restrictions atomically', () => {
    const advanced = fixture(); advanced.clanCaste = clanCasteState('warrior'); advanced.phenotypeId = 'phenotype.elemental'; advanced.clanSubAffiliationId = 'ghost-bear'
    const advancedTxn = buildLifeModuleTransaction(advanced, [{ kind: 'grant-clan-package', awardId: 'stage0.elemental-advanced', packageId: 'elemental-advanced' }])
    validateLifeModuleTransaction(advancedTxn)
    expect(advancedTxn.status).toBe('validated')
    const invalidAdvanced = fixture(); invalidAdvanced.clanCaste = clanCasteState('warrior'); invalidAdvanced.phenotypeId = 'phenotype.elemental'; invalidAdvanced.clanSubAffiliationId = 'snow-raven'
    const invalidTxn = buildLifeModuleTransaction(invalidAdvanced, [{ kind: 'grant-clan-package', awardId: 'stage0.elemental-advanced', packageId: 'elemental-advanced' }])
    expect(invalidTxn.status).toBe('failed')
    const aerospace = fixture(); aerospace.clanCaste = clanCasteState('warrior'); aerospace.phenotypeId = 'phenotype.aerospace'; aerospace.clanSubAffiliationId = 'snow-raven'
    const aerospaceTxn = buildLifeModuleTransaction(aerospace, [{ kind: 'grant-clan-package', awardId: 'stage0.aerospace-naval', packageId: 'aerospace-naval' }])
    validateLifeModuleTransaction(aerospaceTxn)
    expect(aerospaceTxn.status).toBe('validated')
  })

  it('executes the source-shared Aerospace row only with an explicit Aerospace identity', () => {
    const base = fixture(); base.clanCaste = clanCasteState('warrior'); base.phenotypeId = 'phenotype.aerospace'
    const missing = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.aerospace-protomech', packageId: 'aerospace-protomech' }])
    expect(missing.status).toBe('failed')
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.aerospace-protomech', packageId: 'aerospace-protomech', warriorIdentity: 'aerospace-warrior' }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanWarriorIdentity).toBe('aerospace-warrior')
    expect(committed.attributes.find((entry) => entry.attributeId === 'DEX')?.accumulatedXp).toBe(250)
    expect(committed.provenance.some((entry) => entry.source?.page === 71)).toBe(true)
  })

  it('keeps ProtoMech gated without applying the shared Aerospace awards', () => {
    const base = fixture(); base.clanCaste = clanCasteState('warrior'); base.phenotypeId = 'phenotype.aerospace'
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.aerospace-protomech', packageId: 'aerospace-protomech', warriorIdentity: 'protomech-warrior' }])
    expect(transaction.status).toBe('failed')
    expect(transaction.prospectiveState).toBeNull()
  })

  it('rejects Ghost Bear Aerospace atomically through the direct package operation', () => {
    const base = fixture()
    base.clanCaste = clanCasteState('warrior')
    base.clanSubAffiliationId = 'ghost-bear'
    base.phenotypeId = 'phenotype.aerospace'
    const original = structuredClone(base)
    const transaction = buildLifeModuleTransaction(base, [{
      kind: 'grant-clan-package', awardId: 'stage0.aerospace-protomech',
      packageId: 'aerospace-protomech', warriorIdentity: 'aerospace-warrior',
    }])
    expect(transaction.status).toBe('failed')
    expect(transaction.errors.map(({ message }) => message).join(' ')).toContain('Ghost Bear cannot select the Aerospace Phenotype')
    expect(transaction.prospectiveState).toBeNull()
    expect(base).toEqual(original)
  })

  it('commits Warrior Other fixed awards and identity atomically', () => {
    const base = fixture(); base.clanCaste = clanCasteState('warrior')
    base.clanBirthOrigin = clanBirthOriginState('freeborn')
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.warrior-other', packageId: 'warrior-other', warriorIdentity: 'warrior-other' }])
    validateLifeModuleTransaction(transaction)
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanWarriorIdentity).toBe('warrior-other')
    expect(committed.attributes.find((entry) => entry.attributeId === 'BOD')?.accumulatedXp).toBe(175)
    expect(committed.traits.find((entry) => entry.traitId === 'trait.reputation')?.accumulatedXp).toBe(-75)
  })
})
