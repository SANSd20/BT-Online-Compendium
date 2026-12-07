import { describe, expect, it } from 'vitest'
import { LIFE_MODULE_CATALOG } from '../domain/lifeModules/catalog'
import { INDEPENDENT_ID, INDEPENDENT_ANTALLOS_ID, INDEPENDENT_ASTROKASZY_ID, INDEPENDENT_GENERIC_ID, INDEPENDENT_MERCENARY_ID, INDEPENDENT_PIRATE_ID, INDEPENDENT_SPACER_ID, INDEPENDENT_TORTUGA_ID } from '../domain/lifeModules/affiliations'
import { applyStage0Affiliation, createLifeModuleCharacter } from './lifeModuleEngine'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { validateCharacter } from '../validation/validateCharacter'

const ids = [INDEPENDENT_ID, INDEPENDENT_ANTALLOS_ID, INDEPENDENT_ASTROKASZY_ID, INDEPENDENT_GENERIC_ID, INDEPENDENT_MERCENARY_ID, INDEPENDENT_PIRATE_ID, INDEPENDENT_SPACER_ID, INDEPENDENT_TORTUGA_ID]

describe('Independent Stage 0 fixed awards', () => {
  it('publishes all eight p.73 contexts with source provenance and costs', () => {
    for (const id of ids) {
      const entry = LIFE_MODULE_CATALOG.find((candidate) => candidate.id === id)
      expect(entry).toBeDefined()
      expect(entry?.stage).toBe(0)
      expect(entry?.source.page).toBe(73)
      expect(entry?.awards.length).toBeGreaterThan(0)
      expect(entry?.awards.some((award) => award.kind === 'fixed')).toBe(true)
    }
    expect(LIFE_MODULE_CATALOG.find((entry) => entry.id === INDEPENDENT_ID)?.costXp).toBe(50)
    expect(ids.slice(1).map((id) => LIFE_MODULE_CATALOG.find((entry) => entry.id === id)?.costXp)).toEqual([0, 0, 0, 0, 0, 0, 0])
  })

  it('preserves the source-specific Skill domains for every constrained context', () => {
    const expected: Record<string, string[]> = {
      [INDEPENDENT_ANTALLOS_ID]: ['skill.acting/', 'skill.escape-artist/', 'skill.martial-arts/', 'skill.melee-weapons/', 'skill.small-arms/', 'skill.survival/Desert'],
      [INDEPENDENT_ASTROKASZY_ID]: ['skill.acting/', 'skill.martial-arts/', 'skill.melee-weapons/', 'skill.small-arms/', 'skill.survival/Desert', 'skill.thrown-weapons/Any'],
      [INDEPENDENT_PIRATE_ID]: ['skill.acting/', 'skill.escape-artist/', 'skill.martial-arts/', 'skill.melee-weapons/', 'skill.small-arms/', 'skill.survival/Any'],
      [INDEPENDENT_SPACER_ID]: ['skill.appraisal/', 'skill.interest/Any', 'skill.navigation/Space', 'skill.negotiation/', 'skill.sensor-operations/'],
      [INDEPENDENT_TORTUGA_ID]: ['skill.acting/', 'skill.escape-artist/', 'skill.melee-weapons/', 'skill.small-arms/', 'skill.survival/Any'],
    }
    for (const [id, domain] of Object.entries(expected)) {
      const choices = LIFE_MODULE_CATALOG.find((entry) => entry.id === id)?.awards.filter((award) => award.kind === 'modeled-skill-choice') ?? []
      expect(choices.length).toBeGreaterThan(0)
      for (const choice of choices) expect(choice.allowedDestinationKeys).toEqual(domain)
    }
    expect(LIFE_MODULE_CATALOG.find((entry) => entry.id === INDEPENDENT_GENERIC_ID)?.awards.every((award) => award.kind !== 'modeled-skill-choice' || !award.allowedDestinationKeys)).toBe(true)
    expect(LIFE_MODULE_CATALOG.find((entry) => entry.id === INDEPENDENT_MERCENARY_ID)?.awards.every((award) => award.kind !== 'modeled-skill-choice' || !award.allowedDestinationKeys)).toBe(true)
  })

  it('requires and atomically resolves every mandatory choice occurrence', () => {
    const choiceSets: Record<string, Record<string, string>> = {
      [INDEPENDENT_ANTALLOS_ID]: { 'antallos.choice.1': 'skill.martial-arts', 'antallos.choice.2': 'skill.melee-weapons' },
      [INDEPENDENT_ASTROKASZY_ID]: { 'astrokaszy.choice.1': 'skill.martial-arts', 'astrokaszy.choice.2': 'skill.melee-weapons' },
      [INDEPENDENT_GENERIC_ID]: { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'generic.choice.1': 'skill.negotiation', 'generic.choice.2': 'skill.negotiation', 'generic.choice.3': 'skill.negotiation', 'generic.choice.4': 'skill.negotiation' },
      [INDEPENDENT_MERCENARY_ID]: { 'mercenary.choice': 'skill.negotiation' },
      [INDEPENDENT_PIRATE_ID]: { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'pirate.choice.1': 'skill.martial-arts', 'pirate.choice.2': 'skill.melee-weapons', 'pirate.choice.3': 'skill.small-arms' },
      [INDEPENDENT_SPACER_ID]: { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'spacer.choice': 'skill.negotiation' },
      [INDEPENDENT_TORTUGA_ID]: { independentSecondaryLanguage: 'English', 'tortuga.choice.1': 'skill.melee-weapons', 'tortuga.choice.2': 'skill.small-arms', 'tortuga.choice.3': 'skill.acting' },
    }
    const parent = applyStage0Affiliation(createLifeModuleCharacter('Independent parent'), INDEPENDENT_ID, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, 'no')
    expect(parent.creation.lifeModules?.phase).toBe('stage-1-selection')
    for (const [contextId, choices] of Object.entries(choiceSets)) {
      expect(() => applyStage0Affiliation(createLifeModuleCharacter(contextId), contextId, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, contextId)).toThrow(/Choose (a concrete Independent Skill|a valid Independent nearest state|a valid Independent Language)/)
      const committed = applyStage0Affiliation(createLifeModuleCharacter(contextId), contextId, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, contextId, undefined, undefined, undefined, choices)
      expect(committed.creation.lifeModules?.pendingAwards).toHaveLength(0)
      expect(committed.creation.lifeModules?.stage0SubAffiliation).toBe(contextId)
    }
  })

  it('enforces and persists nearest-state and named-state Language contracts', () => {
    const genericChoices = { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'generic.choice.1': 'skill.negotiation', 'generic.choice.2': 'skill.negotiation', 'generic.choice.3': 'skill.negotiation', 'generic.choice.4': 'skill.negotiation' }
    expect(() => applyStage0Affiliation(createLifeModuleCharacter('invalid state'), INDEPENDENT_GENERIC_ID, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, INDEPENDENT_GENERIC_ID, undefined, undefined, undefined, { ...genericChoices, nearestStateContext: 'not-a-state' })).toThrow('valid Independent nearest state')
    expect(() => applyStage0Affiliation(createLifeModuleCharacter('invalid language'), INDEPENDENT_GENERIC_ID, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, INDEPENDENT_GENERIC_ID, undefined, undefined, undefined, { ...genericChoices, independentSecondaryLanguage: 'Japanese' })).toThrow('valid Independent Language')
    const committed = applyStage0Affiliation(createLifeModuleCharacter('persisted Independent'), INDEPENDENT_ID, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, INDEPENDENT_GENERIC_ID, undefined, undefined, undefined, genericChoices)
    const encoded = encodeCharacter(committed)
    const restored = decodeCharacter(encoded)
    expect(restored.creation.lifeModules).toMatchObject({ independentNearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English' })
    expect(() => applyStage0Affiliation(createLifeModuleCharacter('invalid Tortuga language'), INDEPENDENT_TORTUGA_ID, 'English', undefined, undefined, undefined, 'no', undefined, undefined, undefined, INDEPENDENT_TORTUGA_ID, undefined, undefined, undefined, { independentSecondaryLanguage: 'Mandarin Chinese', 'tortuga.choice.1': 'skill.melee-weapons', 'tortuga.choice.2': 'skill.small-arms', 'tortuga.choice.3': 'skill.acting' })).toThrow('valid Independent Language')
  })

  it('round-trips every applicable Independent context through the production transaction boundary', () => {
    const cases: Array<{ id: string; choices: Record<string, string>; nearest?: string; language?: string }> = [
      { id: INDEPENDENT_ID, choices: {} },
      { id: INDEPENDENT_ANTALLOS_ID, choices: { 'antallos.choice.1': 'skill.martial-arts', 'antallos.choice.2': 'skill.melee-weapons' } },
      { id: INDEPENDENT_ASTROKASZY_ID, choices: { 'astrokaszy.choice.1': 'skill.martial-arts', 'astrokaszy.choice.2': 'skill.melee-weapons' } },
      { id: INDEPENDENT_GENERIC_ID, nearest: 'stage0.federated-suns.crucis-march', language: 'English', choices: { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'generic.choice.1': 'skill.negotiation', 'generic.choice.2': 'skill.negotiation', 'generic.choice.3': 'skill.negotiation', 'generic.choice.4': 'skill.negotiation' } },
      { id: INDEPENDENT_MERCENARY_ID, choices: { 'mercenary.choice': 'skill.negotiation' } },
      { id: INDEPENDENT_PIRATE_ID, nearest: 'stage0.federated-suns.crucis-march', language: 'English', choices: { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'pirate.choice.1': 'skill.martial-arts', 'pirate.choice.2': 'skill.melee-weapons', 'pirate.choice.3': 'skill.small-arms' } },
      { id: INDEPENDENT_SPACER_ID, nearest: 'stage0.federated-suns.crucis-march', language: 'English', choices: { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'spacer.choice': 'skill.negotiation' } },
      { id: INDEPENDENT_TORTUGA_ID, language: 'English', choices: { independentSecondaryLanguage: 'English', 'tortuga.choice.1': 'skill.melee-weapons', 'tortuga.choice.2': 'skill.small-arms', 'tortuga.choice.3': 'skill.acting' } },
    ]

    for (const testCase of cases) {
      const committed = applyStage0Affiliation(
        createLifeModuleCharacter(`Independent ${testCase.id}`),
        INDEPENDENT_ID,
        'English',
        undefined,
        undefined,
        undefined,
        'no',
        undefined,
        undefined,
        undefined,
        testCase.id === INDEPENDENT_ID ? 'no' : testCase.id,
        undefined,
        undefined,
        undefined,
        testCase.choices,
      )
      const encoded = encodeCharacter(committed)
      const restored = decodeCharacter(encoded)
      const state = restored.creation.lifeModules!
      const history = restored.lifeModuleHistory.filter((entry) => entry.moduleId === INDEPENDENT_ID)

      expect(state.stage0AffiliationContext).toBe(INDEPENDENT_ID)
      expect(state.stage0SubAffiliation).toBe(testCase.id === INDEPENDENT_ID ? 'no' : testCase.id)
      expect(state.phase).toBe('stage-1-selection')
      expect(state.currentStage).toBe(1)
      expect(state.pendingAwards).toEqual([])
      expect(state.resolvedAwards.length).toBeGreaterThan(0)
      expect(history).toHaveLength(1)
      expect(history[0].moduleId).toBe(INDEPENDENT_ID)
      expect(history[0].provenanceIds.length).toBeGreaterThan(0)
      expect(restored.provenance.some((entry) => history[0].provenanceIds.includes(entry.id))).toBe(true)
      expect(restored.affiliations.filter((entry) => entry.affiliationId === 'affiliation.independent')).toHaveLength(2)
      expect(restored.xp.creation.allocated).toBe(committed.xp.creation.allocated)
      expect(restored.xp.creation.remaining).toBe(committed.xp.creation.remaining)
      expect(restored.skills.flatMap((entry) => entry.sourceAwards).length).toBe(committed.skills.flatMap((entry) => entry.sourceAwards).length)
      if (testCase.nearest) expect(state.independentNearestStateContext).toBe(testCase.nearest)
      if (testCase.language) expect(state.independentSecondaryLanguage).toBe(testCase.language)
      expect(validateCharacter(restored).issues.filter((issue) => issue.severity === 'error')).toEqual([])
    }
  })

  it('preserves negative persistence validation for Independent identity, provenance, choices, and language contracts', () => {
    const valid = applyStage0Affiliation(
      createLifeModuleCharacter('Independent negative fixture'),
      INDEPENDENT_ID,
      'English',
      undefined,
      undefined,
      undefined,
      'no',
      undefined,
      undefined,
      undefined,
      INDEPENDENT_GENERIC_ID,
      undefined,
      undefined,
      undefined,
      { nearestStateContext: 'stage0.federated-suns.crucis-march', independentSecondaryLanguage: 'English', 'generic.choice.1': 'skill.negotiation', 'generic.choice.2': 'skill.negotiation', 'generic.choice.3': 'skill.negotiation', 'generic.choice.4': 'skill.negotiation' },
    )
    const invalid = (mutate: (value: ReturnType<typeof decodeCharacter>) => void) => {
      const copy = decodeCharacter(encodeCharacter(valid))
      mutate(copy)
      return validateCharacter(copy).issues.map((issue) => issue.id)
    }
    expect(invalid((value) => { value.creation.lifeModules!.stage0SubAffiliation = INDEPENDENT_PIRATE_ID }).length).toBeGreaterThan(0)
    expect(invalid((value) => { value.lifeModuleHistory[0].moduleId = INDEPENDENT_GENERIC_ID }).length).toBeGreaterThan(0)
    expect(invalid((value) => { value.creation.lifeModules!.independentNearestStateContext = 'not-a-state' }).length).toBeGreaterThan(0)
    expect(invalid((value) => { value.creation.lifeModules!.independentSecondaryLanguage = 'Japanese' }).length).toBeGreaterThan(0)
  })
})
