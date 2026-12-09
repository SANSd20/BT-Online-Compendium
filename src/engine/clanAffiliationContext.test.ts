import { describe, expect, it } from 'vitest'
import { CLAN_AFFILIATION_CONTEXTS } from '../domain/lifeModules/affiliations'
import { resolveAffiliationBoundLifeModuleDestination, createLifeModuleCharacter } from './lifeModuleEngine'

describe('internal Clan affiliation Skill context', () => {
  it.each(CLAN_AFFILIATION_CONTEXTS)('uses English with no secondary language for $displayName', (context) => {
    expect(context.primaryLanguage).toBe('English')
    expect(context.secondaryLanguages).toEqual([])
  })

  it('resolves Protocol/Affiliation to the canonical Clan subject through the existing engine', () => {
    const character = createLifeModuleCharacter('Clan context fixture')
    character.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'test-clan-context' })

    expect(resolveAffiliationBoundLifeModuleDestination(character, 'skill.protocol', 'Protocol/Affiliation')).toEqual({
      type: 'skill',
      address: { skillId: 'skill.protocol', parameter: { kind: 'subskill', value: 'Clan' } },
      displayName: 'Protocol/Clan',
    })
  })
})
