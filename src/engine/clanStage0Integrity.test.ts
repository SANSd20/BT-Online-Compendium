import { clanIdentityState } from '../domain/character/clanIdentity'
import { createClanSubAffiliationDraft } from '../domain/character/clanSubAffiliation'
import { describe, expect, it } from 'vitest'
import type { CharacterDefinition } from '../domain/character/model'
import { evaluateClanStage0Eligibility } from '../domain/character/clanStage0Eligibility'
import { decodeCharacter, encodeCharacter } from '../persistence/characterCodec'
import { validateCharacter } from '../validation/validateCharacter'
import { applyClanStage0Affiliation, applyUniversalStage0, createLifeModuleCharacter, previewClanStage0, type ClanStage0Request } from './lifeModuleEngine'

const invading: ClanStage0Request = {
  category: 'invading-clan', clanId: 'snow-raven', caste: 'warrior',
  birthOrigin: 'freeborn', phenotypeId: 'phenotype.normal-human', warriorIdentity: 'warrior-other',
}
const homeworld: ClanStage0Request = { ...invading, category: 'homeworld-clan', clanId: 'blood-spirit' }
const aerospace: ClanStage0Request = { ...invading, birthOrigin: 'trueborn', phenotypeId: 'phenotype.aerospace', warriorIdentity: 'aerospace-warrior' }
const make = () => createLifeModuleCharacter('Clan Stage 0 integrity')
const decode = (character: CharacterDefinition) => decodeCharacter(encodeCharacter(character), { allowInternalClanRecord: true })
const english = (character: CharacterDefinition) => character.skills.find(({ address }) => address.skillId === 'skill.language' && address.parameter?.value === 'English')!
const homeworldRecord = (character: CharacterDefinition) => character.clanPackageHistory![0]

describe('R3A Universal award integrity', () => {
  it.each([
    ['missing English ledger', (base: CharacterDefinition) => { base.skills = base.skills.filter((entry) => entry !== english(base)) }],
    ['missing fixed award', (base: CharacterDefinition) => { english(base).sourceAwards.splice(1, 1) }],
    ['missing affiliation award', (base: CharacterDefinition) => { english(base).sourceAwards.splice(0, 1) }],
    ['altered award provenance', (base: CharacterDefinition) => { english(base).sourceAwards[0].provenanceId = 'foreign' }],
    ['missing Perception', (base: CharacterDefinition) => { base.skills = base.skills.filter(({ address }) => address.skillId !== 'skill.perception') }],
    ['missing Attribute contribution', (base: CharacterDefinition) => { base.attributes[0].sourceAwards = [] }],
  ] as const)('rejects %s without changing the original record', (_label, mutate) => {
    const base = applyUniversalStage0(make(), 'stage0.clan.invading-clan')
    mutate(base)
    const original = structuredClone(base)
    expect(() => previewClanStage0(base, invading)).toThrow('Established Universal Stage 0')
    expect(() => applyClanStage0Affiliation(base, invading)).toThrow('Established Universal Stage 0')
    expect(base).toEqual(original)
  })

  it('preserves contributions when reusing a compatible Universal package with subsequent XP', () => {
    const base = applyUniversalStage0(make(), 'stage0.clan.invading-clan')
    const englishLedger = english(base)
    base.provenance.push({ id: 'additional-english', kind: 'derived', description: 'Additional English XP' })
    englishLedger.sourceAwards.push({ id: 'english-extra-award', provenanceId: 'additional-english', xp: 5 })
    englishLedger.accumulatedXp += 5
    const original = structuredClone(base)
    expect(previewClanStage0(base, invading).status).toBe('validated')
    const committed = applyClanStage0Affiliation(base, invading)
    expect(english(committed).sourceAwards.map(({ xp }) => xp)).toEqual([20, 20, 5])
    expect(committed.lifeModuleHistory.filter(({ moduleId }) => moduleId === 'stage0.universal-fixed-xp')).toHaveLength(1)
    expect(decode(committed)).toEqual(committed)
    expect(base).toEqual(original)
  })
})

describe('R3A completed Clan record integrity', () => {
  it.each([
    ['missing Blood Spirit BOD', (base: CharacterDefinition) => { homeworldRecord(base).awards = homeworldRecord(base).awards.filter(({ id }) => id !== 'blood-spirit.bod') }],
    ['altered Blood Spirit BOD', (base: CharacterDefinition) => { homeworldRecord(base).awards.find(({ id }) => id === 'blood-spirit.bod')!.amount = -999 }],
    ['missing individual history', (base: CharacterDefinition) => { delete base.clanPackageHistory }],
    ['duplicate individual history', (base: CharacterDefinition) => { base.clanPackageHistory!.push(structuredClone(homeworldRecord(base))) }],
    ['wrong parent', (base: CharacterDefinition) => { base.clanAffiliationPackageId = 'invading-clan' }],
    ['missing caste history', (base: CharacterDefinition) => { base.lifeModuleHistory = base.lifeModuleHistory.filter(({ moduleId }) => !moduleId.endsWith('.warrior-other')) }],
    ['altered ledger ownership', (base: CharacterDefinition) => {
      const owner = base.lifeModuleHistory.find(({ moduleId }) => moduleId.endsWith('.blood-spirit'))!.provenanceIds[0]
      base.attributes.find(({ attributeId }) => attributeId === 'BOD')!.sourceAwards.find(({ provenanceId }) => provenanceId === owner)!.xp = -999
    }],
  ] as const)('rejects %s on character validation and internal decode', (_label, alter) => {
    const committed = applyClanStage0Affiliation(make(), homeworld)
    alter(committed)
    const original = structuredClone(committed)
    expect(validateCharacter(committed).issues.some(({ id }) => id === 'clan.stage-0.integrity')).toBe(true)
    expect(() => decode(committed)).toThrow()
    expect(committed).toEqual(original)
  })

  it.each([
    ['Field Aptitude', (base: CharacterDefinition) => { delete base.clanFieldAptitude }],
    ['Glass Jaw', (base: CharacterDefinition) => { base.traits = base.traits.filter(({ traitId }) => traitId !== 'trait.glass-jaw') }],
    ['birth-origin provenance', (base: CharacterDefinition) => { base.provenance = base.provenance.filter((entry) => !entry.description.startsWith('Clan birth origin:')) }],
    ['G-Tolerance', (base: CharacterDefinition) => { base.traits = base.traits.filter(({ traitId }) => traitId !== 'trait.g-tolerance') }],
  ] as const)('rejects completed Trueborn Aerospace without %s', (_name, alter) => {
    const committed = applyClanStage0Affiliation(make(), aerospace)
    expect(decode(committed)).toEqual(committed)
    alter(committed)
    expect(validateCharacter(committed).issues.some(({ id }) => id === 'clan.stage-0.integrity')).toBe(true)
    expect(() => decode(committed)).toThrow()
  })

  it('preserves original award ownership when a separately sourced adjustment reduces current XP', () => {
    const committed = applyClanStage0Affiliation(make(), homeworld)
    const strength = committed.attributes.find(({ attributeId }) => attributeId === 'STR')!
    const adjustment = strength.accumulatedXp % 100
    expect(adjustment).toBeGreaterThan(0)
    committed.provenance.push({ id: 'later-strength-adjustment', kind: 'derived', description: 'Later STR adjustment' })
    strength.sourceAwards.push({ id: 'later-strength-award', xp: -adjustment, provenanceId: 'later-strength-adjustment' })
    strength.accumulatedXp -= adjustment
    committed.xp.creation.allocated -= adjustment
    expect(decode(committed)).toEqual(committed)
  })

  it('rejects changes to required choice ownership and signed XP', () => {
    const request = { ...homeworld, clanId: 'star-adder', caste: 'scientist', warriorIdentity: undefined, choices: {
      'star-adder.compulsion': 'Compulsion/Adder Arrogance', 'scientist.interest': 'Clan History', 'scientist.science': 'Physics',
    } } as const
    const base = applyClanStage0Affiliation(make(), request)
    expect(decode(base)).toEqual(base)
    const changedOwner = structuredClone(base)
    homeworldRecord(changedOwner).choices[0].packageId = 'stage0.clan-package.scientist'
    expect(() => decode(changedOwner)).toThrow()
    homeworldRecord(base).awards.find(({ id }) => id === 'star-adder.compulsion')!.amount = 60
    expect(() => decode(base)).toThrow()
  })
})

describe('R3A Clan Trait restrictions', () => {
  const addTrait = (base: CharacterDefinition, traitId: string) => {
    base.provenance.push({ id: traitId, kind: 'derived', description: 'Existing Trait' })
    base.traits.push({ traitId, accumulatedXp: 100, attainedTp: 1, active: true, parameters: {}, sourceAwards: [{ id: `${traitId}.award`, xp: 100, provenanceId: traitId }] })
  }

  it.each([
    [homeworld, 'trait.property', 'Property'],
    [homeworld, 'trait.extra-income', 'Extra Income'],
    [homeworld, 'trait.title', 'Trueborn Trait'],
    [invading, 'trait.property', 'Property'],
  ] as const)('rejects a prohibited active %s Trait', (request, traitId, message) => {
    const base = make()
    addTrait(base, traitId)
    const original = structuredClone(base)
    const preview = previewClanStage0(base, request)
    expect(preview.status).toBe('failed')
    expect(preview.prospectiveState).toBeNull()
    expect(preview.errors.map((entry) => entry.message).join(' ')).toContain(message)
    expect(() => applyClanStage0Affiliation(base, request)).toThrow()
    expect(base).toEqual(original)

    const committed = applyClanStage0Affiliation(make(), request)
    addTrait(committed, traitId)
    expect(() => decode(committed)).toThrow()
  })

  it('preserves an existing Title with Trueborn origin and Trait without granting Title automatically', () => {
    const base = make()
    addTrait(base, 'trait.title')
    expect(previewClanStage0(base, aerospace).status).toBe('failed')
    addTrait(base, 'trait.trueborn')
    base.traits[1].attainedTp = 2
    base.traits[1].sourceAwards[0].xp = 200
    base.traits[1].accumulatedXp = 200
    expect(previewClanStage0(base, aerospace).status).toBe('validated')
    expect(applyClanStage0Affiliation(make(), aerospace).traits.some(({ traitId }) => traitId === 'trait.title')).toBe(false)
  })
})

describe('R3A runtime eligibility', () => {
  it('rejects a missing request object as a validation error', () => {
    const request = null as unknown as ClanStage0Request
    expect(evaluateClanStage0Eligibility(request).status).toBe('invalid')
    expect(() => previewClanStage0(make(), request)).toThrow('requires a request object')
  })

  it.each(['wrong', undefined, null, 1, 'homeworld-clan'])('rejects invalid parent %s without a runtime access error', (category) => {
    const request = { ...invading, category } as ClanStage0Request
    const base = make()
    const original = structuredClone(base)
    const eligibility = evaluateClanStage0Eligibility(request)
    expect(eligibility).toMatchObject({ status: 'invalid', classifications: { unifiedExecution: 'unsupported' } })
    expect(() => previewClanStage0(base, request)).toThrow('Clan Stage 0 request is invalid')
    expect(() => applyClanStage0Affiliation(base, request)).toThrow('Clan Stage 0 request is invalid')
    expect(base).toEqual(original)
  })

  it.each([
    [{ 'coyote.trait': 'Natural Aptitude/Computers' }, 'mechanically-unsupported', 'governed and unsupported'],
    [{ 'coyote.trait': 7 }, 'invalid', 'must be text'],
    [{ 'wolf.skills.one': 'Leadership' }, 'invalid', 'do not belong'],
  ])('reports supplied choice defects while also reporting the missing choice', (choices, status, reason) => {
    const request = { ...homeworld, clanId: 'coyote', choices } as ClanStage0Request
    const eligibility = evaluateClanStage0Eligibility(request)
    expect(eligibility.status).toBe(status)
    expect(eligibility.classifications.unifiedExecution).toBe('unsupported')
    expect(eligibility.reasons.join(' ')).toContain(reason)
    expect(eligibility.reasons.join(' ')).toContain('Required Stage 0 choices are unresolved:')
    expect(eligibility.reasons.join(' ')).toContain('coyote.survival')
  })
})

describe('R3A-R1 strict Clan Stage 0 acceptance', () => {
  it.each([homeworld, aerospace])('rejects a unified record stripped of provenance', (request) => {
    const character = applyClanStage0Affiliation(make(), request)
    expect(decode(character)).toEqual(character)
    character.provenance = character.provenance.filter(({ source }) =>
      source?.ruleId !== 'trueborn-freeborn-distinction' && source?.ruleId !== 'clan-phenotype-bonus')
    if (request === homeworld) {
      const history = homeworldRecord(character)
      history.awards = history.awards.filter(({ id }) => id !== 'blood-spirit.bod')
      character.clanSubAffiliationDraft = createClanSubAffiliationDraft('blood-spirit')
    }
    const original = structuredClone(character)
    expect(() => decode(character)).toThrow('birth-origin provenance')
    expect(validateCharacter(character, { clanRecordBoundary: 'completed' }).valid).toBe(false)
    expect(() => applyClanStage0Affiliation(character, request)).toThrow('already committed')
    expect(character).toEqual(original)
  })

  it('round-trips an explicit unfinished Clan draft internally and keeps public import closed', () => {
    const draft = make()
    draft.clanIdentity = clanIdentityState()
    draft.clanSubAffiliationDraft = createClanSubAffiliationDraft('blood-spirit')
    expect(decode(draft)).toEqual(draft)
    expect(() => decodeCharacter(encodeCharacter(draft))).toThrow('Clan character import is not enabled')
    expect(validateCharacter(draft, { clanRecordBoundary: 'completed' }).valid).toBe(false)
    expect(previewClanStage0(draft, homeworld).status).toBe('validated')
  })

  it('rejects identity-only snapshots and leaves non-Clan unfinished drafts readable', () => {
    const draft = make()
    expect(decodeCharacter(encodeCharacter(draft))).toEqual(draft)
    draft.clanIdentity = clanIdentityState()
    const original = structuredClone(draft)
    expect(() => decode(draft)).toThrow('Completed Clan Stage 0 requires canonical')
    expect(draft).toEqual(original)
  })

  it('rejects the public import of Clan package evidence even if the identity was removed', () => {
    const character = applyClanStage0Affiliation(make(), homeworld)
    delete character.clanIdentity
    expect(() => decodeCharacter(encodeCharacter(character))).toThrow('Clan character import is not enabled')
    expect(() => decode(character)).toThrow('Completed Clan Stage 0 requires canonical')
  })
})
