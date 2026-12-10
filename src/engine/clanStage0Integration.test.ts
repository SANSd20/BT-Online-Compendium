import { describe, expect, it } from 'vitest'
import type { CharacterDefinition } from '../domain/character/model'
import { attributeLegality } from '../domain/character/attributeLegality'
import { getOptimizationPreview } from '../domain/lifeModules/finalReview'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { validateCharacter } from '../validation/validateCharacter'
import { clanBirthOriginState, clanCasteState, clanIdentityState } from '../domain/character/clanIdentity'
import { applyClanStage0Affiliation, buildLifeModuleTransaction, commitLifeModuleTransaction, createLifeModuleCharacter, previewClanStage0, validateLifeModuleTransaction, type ClanStage0Request } from './lifeModuleEngine'

const freeborn = { birthOrigin: 'freeborn', phenotypeId: 'phenotype.normal-human' } as const
const warriorOther = { ...freeborn, caste: 'warrior', warriorIdentity: 'warrior-other' } as const
const homeworld = { ...warriorOther, category: 'homeworld-clan' } as const

function mechanics(character: CharacterDefinition) {
  const ids = new Map<string, string>()
  return JSON.parse(JSON.stringify(character, (_, value: unknown) => {
    if (typeof value !== 'string') return value
    if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return '<timestamp>'
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)) return value
    if (!ids.has(value)) ids.set(value, `<id-${ids.size}>`)
    return ids.get(value)
  }))
}

function commitWithParity(request: ClanStage0Request) {
  const base = createLifeModuleCharacter('R2E integration matrix')
  const original = structuredClone(base)
  const first = previewClanStage0(base, request)
  expect(first.errors).toEqual([])
  expect(first.status).toBe('validated')
  const committed = applyClanStage0Affiliation(base, request)
  const expected = mechanics(committed)
  expect(mechanics(first.prospectiveState!)).toEqual(expected)
  expect(mechanics(previewClanStage0(base, request).prospectiveState!)).toEqual(expected)
  expect(decodeCharacter(encodeCharacter(committed), { allowInternalClanRecord: true })).toEqual(committed)
  expect(() => decodeCharacter(encodeCharacter(committed))).toThrow()
  expect(committed.clanBirthOrigin?.id).toBe(request.birthOrigin)
  expect(committed.phenotypeId).toBe(request.phenotypeId)
  expect(committed.clanSubAffiliationId).toBe(request.clanId)
  expect(committed.clanCaste?.id).toBe(request.caste)
  expect(committed.lifeModuleHistory.map(({ costXp }) => costXp)).toEqual([
    850, request.category === 'homeworld-clan' ? 50 : 75, 0, 0,
  ])
  expect(base).toEqual(original)
  return committed
}

describe('R2E unified Homeworld and caste routes', () => {
  const cases = [
    [{ ...homeworld, clanId: 'blood-spirit' }, 'blood-spirit.bod', 25],
    [{ ...homeworld, clanId: 'cloud-cobra', caste: 'merchant', warriorIdentity: undefined, choices: { 'cloud-cobra.theology': 'Interest/Theology/Clan Theology', 'cloud-cobra.other-skill': 'Negotiation', 'merchant.protocol': 'Clan History' } }, 'cloud-cobra.theology', 20],
    [{ ...homeworld, clanId: 'coyote', caste: 'technician', warriorIdentity: undefined, choices: { 'coyote.trait': 'Custom Vehicle', 'coyote.survival': 'Survival/Arctic', 'technician.interest': 'Engineering', 'technician.technician': 'Mechanical' } }, 'coyote.survival', 10],
    [{ ...homeworld, clanId: 'fire-mandrill', choices: { 'fire-mandrill.attributes.positive': 'DEX', 'fire-mandrill.attributes.negative': 'CHA', 'fire-mandrill.trait': 'Combat Sense', 'fire-mandrill.skills.one': 'Leadership', 'fire-mandrill.skills.two': 'Perception', 'fire-mandrill.secondary-language': 'Language/Secondary/Japanese' } }, 'fire-mandrill.attributes.negative', -20],
    [{ ...homeworld, clanId: 'goliath-scorpion', choices: { 'goliath-scorpion.trait': 'Exceptional Attribute/INT', 'goliath-scorpion.language': 'Goliath Scorpion Battle Language' } }, 'goliath-scorpion.trait', 100],
    [{ ...homeworld, clanId: 'ice-hellion', caste: 'laborer', warriorIdentity: undefined, choices: { 'laborer.career': 'Carpentry', 'laborer.interest': 'History' } }, 'ice-hellion.survival', 10],
    [{ ...homeworld, clanId: 'star-adder', caste: 'scientist', warriorIdentity: undefined, choices: { 'star-adder.compulsion': 'Compulsion/Adder Arrogance', 'scientist.interest': 'History', 'scientist.science': 'Physics' } }, 'star-adder.compulsion', -60],
    [{ ...homeworld, clanId: 'steel-viper', birthOrigin: 'trueborn', phenotypeId: 'phenotype.mechwarrior', choices: { 'steel-viper.survival': 'Survival/Arctic' } }, 'steel-viper.survival', 20],
  ] as const satisfies ReadonlyArray<readonly [ClanStage0Request, string, number]>

  it.each(cases)('applies complete package history with signed award %s', (request, awardId, amount) => {
    const result = commitWithParity(request)
    const history = result.clanPackageHistory![0]
    expect(history.awards).toContainEqual(expect.objectContaining({ id: awardId, amount }))
    expect(result.skills.find(({ address }) => address.skillId === 'skill.language' && address.parameter?.value === 'English')?.accumulatedXp).toBe(40)
    const caste = result.lifeModuleHistory.at(-1)!
    for (const [id, value] of Object.entries('choices' in request ? request.choices : {})) {
      if (id.startsWith(`${request.caste}.`)) {
        expect(caste.notes?.some((note) => note.includes(id) && note.includes(value))).toBe(true)
        expect(history.choices.some((choice) => choice.id === id)).toBe(false)
      } else expect(history.choices.some((choice) => choice.id === id)).toBe(true)
    }
    if (request.clanId === 'fire-mandrill') {
      expect(result.skills.find(({ address }) => address.skillId === 'skill.language' && address.parameter?.value === 'Japanese')?.accumulatedXp).toBe(20)
    }
    if (request.clanId === 'goliath-scorpion') {
      expect(result.clanLanguageSelections?.[0]?.language).toBe('Goliath Scorpion Battle Language')
      expect(result.skills.some(({ address }) => address.parameter?.value === 'Goliath Scorpion Battle Language')).toBe(false)
    }
  })
})

describe('R2E unified Warrior and canonical Phenotype routes', () => {
  it.each([
    ['mechwarrior', 'mechwarrior', 'snow-raven', 'phenotype.mechwarrior'],
    ['elemental', 'elemental', 'hells-horses', 'phenotype.elemental'],
    ['elemental-advanced', 'elemental-advanced', 'hells-horses', 'phenotype.elemental'],
    ['elemental-advanced', 'elemental-advanced', 'ghost-bear', 'phenotype.elemental'],
    ['aerospace-warrior', 'aerospace-protomech', 'snow-raven', 'phenotype.aerospace'],
    ['aerospace-naval', 'aerospace-naval', 'snow-raven', 'phenotype.aerospace'],
  ] as const)('applies %s as %s for %s', (warriorIdentity, packageId, clanId, phenotypeId) => {
    const result = commitWithParity({
      category: 'invading-clan', clanId, caste: 'warrior', warriorIdentity, phenotypeId, birthOrigin: 'trueborn',
      choices: clanId === 'ghost-bear' ? { 'ghost-bear.art': 'Art/Painting' } : undefined,
    })
    expect(result.clanWarriorIdentity).toBe(warriorIdentity)
    expect(result.clanCastePackageId).toBe(packageId)
    expect(result.lifeModuleHistory.filter(({ moduleId }) => moduleId === `stage0.clan-package.${packageId}`)).toHaveLength(1)
    expect(result.clanFieldAptitude?.phenotypeId).toBe(phenotypeId)
    const boosts = phenotypeId === 'phenotype.aerospace' ? [['trait.g-tolerance', 1], ['trait.glass-jaw', -3]] :
      phenotypeId === 'phenotype.elemental' ? [['trait.toughness', 3]] : []
    for (const [traitId, attainedTp] of boosts) {
      expect(result.traits.filter((trait) => trait.traitId === traitId)).toEqual([
        expect.objectContaining({ attainedTp, active: true, accumulatedXp: 0, sourceAwards: [expect.objectContaining({ xp: 0 })] }),
      ])
      expect(getOptimizationPreview(result).some(({ destination }) => destination.targetId === traitId)).toBe(false)
    }
    const dex = attributeLegality(result, 'DEX')
    expect(dex.phenotypeModifier).toBe(phenotypeId === 'phenotype.elemental' ? -1 : phenotypeId === 'phenotype.aerospace' ? 2 : 1)
    expect(dex.effectiveMaximum).toBe(phenotypeId === 'phenotype.elemental' ? 7 : 9)
  })

  it.each([
    [{ category: 'homeworld-clan', clanId: 'snow-raven' }, 'does not belong'],
    [{ category: 'invading-clan', clanId: 'ghost-bear', warriorIdentity: 'aerospace-warrior', phenotypeId: 'phenotype.aerospace', birthOrigin: 'trueborn' }, 'cannot select the Aerospace Phenotype'],
    [{ category: 'invading-clan', clanId: 'ghost-bear', warriorIdentity: 'mechwarrior', phenotypeId: 'phenotype.mechwarrior', birthOrigin: 'trueborn' }, 'Fighter Pilot Field Aptitude'],
    [{ clanId: 'steel-viper' }, 'Steel Viper Warrior sub-castes require Trueborn'],
    [{ clanId: 'star-adder' }, 'star-adder.compulsion'],
    [{ clanId: 'coyote', choices: { 'coyote.trait': 'Natural Aptitude/Computers', 'coyote.survival': 'Survival/Arctic' } }, 'governed and unsupported'],
  ] as const satisfies ReadonlyArray<readonly [Partial<ClanStage0Request>, string]>)('rejects gated or incomplete request %s', (overrides, reason) => {
    const base = createLifeModuleCharacter('R2E rejected transaction')
    const original = structuredClone(base)
    const request = { ...homeworld, ...overrides }
    expect(() => previewClanStage0(base, request)).toThrow(reason)
    expect(() => applyClanStage0Affiliation(base, request)).toThrow(reason)
    expect(base).toEqual(original)
  })

  it('rejects a legacy identity-only record without granting its individual package', () => {
    const legacy = createLifeModuleCharacter('Legacy Invading identity')
    legacy.clanIdentity = clanIdentityState()
    legacy.clanSubAffiliationId = 'snow-raven'
    const original = structuredClone(legacy)
    expect(() => decodeCharacter(encodeCharacter(legacy), { allowInternalClanRecord: true })).toThrow('Completed Clan Stage 0 requires canonical')
    expect(legacy).toEqual(original)
    expect(validateCharacter(legacy).issues).toContainEqual(expect.objectContaining({ id: 'clan.sub-affiliation.identity-only', severity: 'warning' }))
    expect(() => applyClanStage0Affiliation(legacy, { ...warriorOther, category: 'invading-clan', clanId: 'snow-raven' })).toThrow('cannot be reapplied or backfilled')
  })
})

describe('R3B approved Stage 0 interpretations', () => {
  it.each([
    ['snow-raven', 'mechwarrior', 'freeborn', 'phenotype.normal-human', 'mechwarrior', { DEX: 75, RFL: 75, WIL: 75, CHA: -25, EDG: -50 }, { 'trait.fit': 25, 'trait.impatient': -50 }, {}],
    ['hells-horses', 'elemental', 'freeborn', 'phenotype.normal-human', 'elemental', { BOD: 125, STR: 125, DEX: -75, CHA: -75 }, {}, { 'skill.martial-arts': 25 }],
    ['snow-raven', 'aerospace-warrior', 'freeborn', 'phenotype.normal-human', 'aerospace-protomech', { BOD: -50, STR: -50, DEX: 150, RFL: 150, CHA: -25, EDG: -25 }, { 'trait.fit': 25, 'trait.impatient': -50 }, {}],
    ['ghost-bear', 'elemental', 'freeborn', 'phenotype.normal-human', 'elemental', { BOD: 125, STR: 125, DEX: -75, CHA: -75 }, {}, { 'skill.martial-arts': 25 }],
    ['ghost-bear', 'elemental', 'trueborn', 'phenotype.elemental', 'elemental', { BOD: 125, STR: 125, DEX: -75, CHA: -75 }, {}, { 'skill.martial-arts': 25 }],
    ['ghost-bear', 'elemental-advanced', 'trueborn', 'phenotype.elemental', 'elemental-advanced', { BOD: 200, STR: 175, DEX: -100, RFL: -75, CHA: -100, EDG: -100 }, { 'trait.patient': 25, 'trait.reputation': 100 }, {}],
    ...(['phenotype.normal-human', 'phenotype.aerospace', 'phenotype.elemental', 'phenotype.mechwarrior'] as const).map((phenotype) =>
      ['snow-raven', 'warrior-other', phenotype === 'phenotype.normal-human' ? 'freeborn' : 'trueborn', phenotype, 'warrior-other',
        { BOD: 75, STR: 50, DEX: 50, RFL: 50, CHA: -25 }, { 'trait.reputation': -75 }, {}] as const),
  ] as const)('commits exactly the %s %s %s %s caste package directly and through unified Stage 0', (clanId, warriorIdentity, birthOrigin, phenotypeId, packageId, attributes, traits, skills) => {
    const request = { category: 'invading-clan', clanId, caste: 'warrior', warriorIdentity, birthOrigin, phenotypeId,
      ...(clanId === 'ghost-bear' ? { choices: { 'ghost-bear.art': 'Art/Painting' } } : {}),
    } as const
    const unified = commitWithParity(request)
    const base = createLifeModuleCharacter('Standalone R3B Warrior')
    base.clanIdentity = clanIdentityState()
    base.clanCaste = clanCasteState('warrior')
    base.clanBirthOrigin = clanBirthOriginState(birthOrigin)
    base.clanSubAffiliationId = clanId
    base.phenotypeId = phenotypeId
    base.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'fixture-clan' })
    const operation = { kind: 'grant-clan-package', awardId: 'stage0.' + warriorIdentity, packageId, ...(warriorIdentity === 'aerospace-warrior' ? { warriorIdentity } : {}) } as const
    const direct = commitLifeModuleTransaction(validateLifeModuleTransaction(buildLifeModuleTransaction(base, [operation])))
    const stacked = buildLifeModuleTransaction(direct, [{ ...operation, packageId: packageId === 'warrior-other' ? 'elemental' : 'warrior-other', warriorIdentity: undefined }])
    expect(stacked.errors[0].message).toContain('caste package is already committed')
    expect(stacked.prospectiveState).toBeNull()
    for (const character of [unified, direct]) {
      expect(character.clanCastePackageId).toBe(packageId)
      const casteHistory = character.lifeModuleHistory.filter(({ source }) => source.ruleId === 'clan-castes')
      expect(casteHistory.map(({ moduleId }) => moduleId)).toEqual(['stage0.clan-package.' + packageId])
      const owns = (awards: CharacterDefinition['attributes'][number]['sourceAwards']) =>
        awards.filter(({ provenanceId }) => casteHistory[0].provenanceIds.includes(provenanceId))
      expect(Object.fromEntries(character.attributes.flatMap((entry) => owns(entry.sourceAwards).map(({ xp }) => [entry.attributeId, xp])))).toEqual(attributes)
      expect(Object.fromEntries(character.traits.flatMap((entry) => owns(entry.sourceAwards).map(({ xp }) => [entry.traitId, xp])))).toEqual(traits)
      expect(Object.fromEntries(character.skills.flatMap((entry) => owns(entry.sourceAwards).map(({ xp }) => [entry.address.skillId, xp])))).toEqual(skills)
    }
    if (birthOrigin === 'freeborn') {
      expect(attributeLegality(unified, 'DEX')).toMatchObject({ phenotypeModifier: 0, effectiveMaximum: 8 })
      expect(unified.clanFieldAptitude).toBeUndefined()
      expect(unified.traits.filter(({ traitId }) => ['trait.toughness', 'trait.glass-jaw', 'trait.g-tolerance'].includes(traitId))).toEqual([])
    }
    if (phenotypeId === 'phenotype.elemental') {
      expect(unified.clanFieldAptitude).toMatchObject({ phenotypeId, associatedFieldIds: ['field.clan-elemental'] })
      expect(unified.traits).toContainEqual(expect.objectContaining({ traitId: 'trait.toughness', active: true }))
    }
  })

  it.each([
    ['ghost-bear', 'aerospace-warrior', 'Freeborn Ghost Bear Aerospace remains gated'],
    ['ghost-bear', 'elemental-advanced', 'requires phenotype.elemental'],
    ['snow-raven', 'aerospace-naval', 'requires phenotype.aerospace'],
  ] as const)('keeps Freeborn %s %s unavailable', (clanId, warriorIdentity, reason) => {
    const base = createLifeModuleCharacter('Restricted R3B Warrior')
    const original = structuredClone(base)
    const request = { ...warriorOther, category: 'invading-clan', clanId, warriorIdentity } as const
    expect(() => previewClanStage0(base, request)).toThrow(reason)
    expect(() => applyClanStage0Affiliation(base, request)).toThrow(reason)
    expect(base).toEqual(original)
  })
})


describe('R3B approved Homeworld choice interpretations', () => {
  const cloud = { ...homeworld, clanId: 'cloud-cobra', choices: {
    'cloud-cobra.theology': 'Interest/Theology/Clan Faith', 'cloud-cobra.other-skill': 'Negotiation',
  } } as const
  const fire = { ...homeworld, clanId: 'fire-mandrill', choices: {
    'fire-mandrill.attributes.positive': 'DEX', 'fire-mandrill.attributes.negative': 'CHA',
    'fire-mandrill.trait': 'Combat Sense', 'fire-mandrill.skills.one': 'Leadership',
    'fire-mandrill.skills.two': 'Perception', 'fire-mandrill.secondary-language': 'Language/Secondary/Japanese',
  } } as const

  it.each([cloud, fire])('applies the same Homeworld choice rules in standalone execution for $clanId', (request) => {
    const base = createLifeModuleCharacter('Standalone Homeworld choice')
    base.clanIdentity = clanIdentityState()
    base.clanCaste = clanCasteState('warrior')
    base.affiliations.push({ affiliationId: 'affiliation.clan', role: 'final', provenanceId: 'fixture-clan' })
    const parent = { kind: 'grant-clan-package', packageId: 'homeworld-clan', awardId: 'stage0.homeworld-clan' } as const
    const individual = { kind: 'grant-homeworld-clan-package', clanId: request.clanId, choices: request.choices } as const
    const selected = commitLifeModuleTransaction(validateLifeModuleTransaction(buildLifeModuleTransaction(base, [parent, individual])))
    expect(selected.clanPackageHistory![0].awards).toEqual(commitWithParity(request).clanPackageHistory![0].awards)
    const invalid = request.clanId === 'cloud-cobra'
      ? { ...request.choices, 'cloud-cobra.other-skill': 'Protocol/Cloud Cobra' }
      : { ...request.choices, 'fire-mandrill.attributes.negative': 'WIL' }
    const original = structuredClone(base)
    const rejected = buildLifeModuleTransaction(base, [parent, { ...individual, choices: invalid }])
    expect(rejected.errors[0].message).toMatch(/cannot repeat fixed Protocol|reserved for the fixed award/)
    expect(rejected.prospectiveState).toBeNull()
    expect(base).toEqual(original)
  })

  it('keeps a known unsupported Cloud Cobra choice visible when Theology is missing', () => {
    const base = createLifeModuleCharacter('Partial Cloud Cobra')
    expect(() => previewClanStage0(base, { ...cloud, choices: { 'cloud-cobra.other-skill': 'Appraisal' } }))
      .toThrow(/mechanically-unsupported:.*cloud-cobra.theology.*governed and unsupported/)
  })

  it.each(['Interest/Clan Remembrance', 'Protocol/Clan'])('accepts distinct Cloud Cobra %s and retains external stacking', (other) => {
    const result = commitWithParity({ ...cloud, choices: { ...cloud.choices, 'cloud-cobra.other-skill': other } })
    const { awards } = result.clanPackageHistory![0]
    expect(awards.filter(({ type }) => type === 'skill-xp').map(({ id, amount }) => [id, amount])).toEqual([
      ['cloud-cobra.protocol', 20], ['cloud-cobra.other-skill', 10], ['cloud-cobra.theology', 20],
    ])
    const [skill, subject] = other.split('/')
    const entry = result.skills.find(({ address }) => address.skillId === 'skill.' + skill.toLowerCase() && address.parameter?.value === subject)!
    expect(entry.sourceAwards.map(({ xp }) => xp)).toEqual([25, 10])
  })

  it.each([
    ['Protocol/Cloud Cobra', 'cannot repeat fixed Protocol'],
    [' protocol / Cloud   Cobra ', 'cannot repeat fixed Protocol'],
    ['Protocol/Cloud Cobra (Ceremony)', 'cannot repeat fixed Protocol'],
    ['Interest/Theology/Clan   Faith', 'Distinct destinations'],
    ['Appraisal', 'governed and unsupported'],
  ])('rejects Cloud Cobra other Skill %s atomically', (other, reason) => {
    const base = createLifeModuleCharacter('Cloud Cobra rejection')
    const original = structuredClone(base)
    const request = { ...cloud, choices: { ...cloud.choices, 'cloud-cobra.other-skill': other } }
    expect(() => previewClanStage0(base, request)).toThrow(reason)
    expect(() => applyClanStage0Affiliation(base, request)).toThrow(reason)
    expect(base).toEqual(original)
  })

  it('rejects a superseded completed Cloud Cobra record with both awards on fixed Protocol', () => {
    const record = commitWithParity(cloud)
    const history = record.clanPackageHistory![0]
    history.awards.find(({ id }) => id === 'cloud-cobra.other-skill')!.destination = 'Protocol/Cloud Cobra'
    const choice = history.choices.find(({ id }) => id === 'cloud-cobra.other-skill')!
    choice.option = choice.resolvedDestination = 'Protocol/Cloud Cobra'
    const negotiation = record.skills.find(({ address }) => address.skillId === 'skill.negotiation')!
    const protocol = record.skills.find(({ address }) => address.skillId === 'skill.protocol' && address.parameter?.value === 'Cloud Cobra')!
    protocol.sourceAwards.push(...negotiation.sourceAwards)
    protocol.accumulatedXp += negotiation.accumulatedXp
    record.skills = record.skills.filter((entry) => entry !== negotiation)
    const original = structuredClone(record)
    expect(() => decodeCharacter(encodeCharacter(record), { allowInternalClanRecord: true })).toThrow('cannot repeat fixed Protocol')
    expect(record).toEqual(original)
  })

  it('preserves Fire Mandrill signed Attribute history and its individual ledger contributions', () => {
    const result = commitWithParity(fire)
    const history = result.clanPackageHistory![0]
    const source = result.lifeModuleHistory.find(({ moduleId }) => moduleId === history.packageId)!.provenanceIds[0]
    const expected = [['WIL', 25], ['DEX', 75], ['CHA', -20]]
    expect(history.awards.filter(({ type }) => type === 'attribute-xp').map(({ destination, amount }) => [destination, amount])).toEqual(expected)
    for (const [attributeId, xp] of expected) {
      expect(result.attributes.find((item) => item.attributeId === attributeId)?.sourceAwards.filter(({ provenanceId }) => provenanceId === source)).toEqual([
        expect.objectContaining({ xp }),
      ])
    }
  })

  it.each([
    ['fire-mandrill.attributes.positive', ' wil ', 'reserved for the fixed award'],
    ['fire-mandrill.attributes.negative', ' WIL ', 'reserved for the fixed award'],
    ['fire-mandrill.attributes.negative', ' dex ', 'Distinct destinations'],
  ])('rejects Fire Mandrill %s = %s through preview, commitment and strict import', (id, value, reason) => {
    const base = createLifeModuleCharacter('Fire Mandrill rejection')
    const original = structuredClone(base)
    const request = { ...fire, choices: { ...fire.choices, [id]: value } }
    expect(() => previewClanStage0(base, request)).toThrow(new RegExp('request is invalid:.*' + reason))
    expect(() => applyClanStage0Affiliation(base, request)).toThrow(reason)
    expect(base).toEqual(original)
    const completed = applyClanStage0Affiliation(base, fire)
    completed.clanPackageHistory![0].choices.find((choice) => choice.id === id)!.option = value
    expect(() => decodeCharacter(encodeCharacter(completed), { allowInternalClanRecord: true })).toThrow(reason)
  })
})
