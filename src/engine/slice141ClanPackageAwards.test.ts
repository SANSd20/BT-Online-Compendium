import { describe, expect, it } from 'vitest'
import { clanCasteState, clanIdentityState } from '../domain/character/clanIdentity'
import { CLAN_AFFILIATION_PACKAGES } from '../domain/character/clanPackages'
import { buildLifeModuleTransaction, commitLifeModuleTransaction, createLifeModuleCharacter, validateLifeModuleTransaction } from './lifeModuleEngine'

describe('Alpha Slice 141 internal Clan package awards', () => {
  function clanFixture() {
    const character = createLifeModuleCharacter('Clan package fixture')
    character.clanIdentity = clanIdentityState()
    character.clanCaste = clanCasteState('warrior')
    character.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'fixture-clan' })
    return character
  }

  it('commits the exact Invading Clan parent package atomically with p. 69 provenance', () => {
    const base = clanFixture()
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.invading-clan', packageId: 'invading-clan' }])
    validateLifeModuleTransaction(transaction)
    expect(transaction.status).toBe('validated')
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanAffiliationPackageId).toBe('invading-clan')
    expect(committed.creation.lifeModules?.moduleXp.spent).toBe((base.creation.lifeModules?.moduleXp.spent ?? 0) + 75)
    expect(committed.creation.lifeModules?.moduleXp.remaining).toBe((base.creation.lifeModules?.moduleXp.remaining ?? 0) - 75)
    expect(committed.traits.filter((entry) => entry.traitId === 'trait.compulsion').map((entry) => [entry.parameters.compulsion, entry.sourceAwards[0]?.xp]).sort()).toEqual([['Arrogance', -50], ['Distrust of Inner Sphere', -100]])
    expect(committed.skills.filter((entry) => entry.address.skillId === 'skill.interest' || entry.address.skillId === 'skill.protocol').map((entry) => [entry.address.parameter?.value, entry.sourceAwards[0]?.xp])).toEqual(expect.arrayContaining([['Clan', 25], ['Clan Remembrance', 25]]))
    expect(committed.provenance.some((entry) => entry.source?.page === 69 && entry.source.ruleId === 'clan-affiliation-packages')).toBe(true)
  })

  it('commits the exact Homeworld Clan parent package atomically with p. 70 provenance', () => {
    const base = clanFixture()
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.homeworld-clan', packageId: 'homeworld-clan' }])
    validateLifeModuleTransaction(transaction)
    expect(transaction.status).toBe('validated')
    const committed = commitLifeModuleTransaction(transaction)
    expect(committed.clanAffiliationPackageId).toBe('homeworld-clan')
    expect(committed.creation.lifeModules?.moduleXp.spent).toBe((base.creation.lifeModules?.moduleXp.spent ?? 0) + 50)
    expect(committed.creation.lifeModules?.moduleXp.remaining).toBe((base.creation.lifeModules?.moduleXp.remaining ?? 0) - 50)
    expect(committed.traits.filter((entry) => entry.traitId === 'trait.compulsion').map((entry) => [entry.parameters.compulsion, entry.sourceAwards[0]?.xp]).sort()).toEqual([['Distrust of Inner Sphere', -100], ['Hate Invading Clans', -100]])
    expect(committed.provenance.some((entry) => entry.source?.page === 70 && entry.source.ruleId === 'clan-affiliation-packages')).toBe(true)
  })

  it('keeps parent package costs aligned with the source catalog and rejects duplicate commitment', () => {
    expect(CLAN_AFFILIATION_PACKAGES.map(({ id, moduleCostXp, source }) => [id, moduleCostXp, source.page])).toEqual([['invading-clan', 75, 69], ['homeworld-clan', 50, 70]])
    const base = clanFixture()
    const first = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.invading-clan', packageId: 'invading-clan' }])
    validateLifeModuleTransaction(first)
    const committed = commitLifeModuleTransaction(first)
    const duplicate = buildLifeModuleTransaction(committed, [{ kind: 'grant-clan-package', awardId: 'stage0.invading-clan', packageId: 'invading-clan' }])
    expect(duplicate.status).toBe('failed')
    expect(duplicate.prospectiveState).toBeNull()
  })

  it('rejects unsupported caste award bundles without mutating the base state', () => {
    const base = clanFixture()
    const transaction = buildLifeModuleTransaction(base, [{ kind: 'grant-clan-package', awardId: 'stage0.elemental', packageId: 'elemental' }])
    expect(transaction.status).toBe('failed')
    expect(transaction.prospectiveState).toBeNull()
    expect(transaction.baseState).toEqual(base)
  })
})
