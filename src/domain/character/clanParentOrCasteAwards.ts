import type { LifeModuleDestination } from '../lifeModules/model'
import type { ClanWarriorIdentity } from './clanIdentity'
import type { ClanAffiliationPackageId, ClanCastePackageId } from './clanPackages'
import { clanCasteChoices, resolveClanCasteSubject } from './clanChoiceOwnership'

export const CLAN_WARRIOR_PACKAGE_IDS: Readonly<Record<ClanWarriorIdentity, ClanCastePackageId>> = {
  mechwarrior: 'mechwarrior',
  elemental: 'elemental',
  'elemental-advanced': 'elemental-advanced',
  'aerospace-warrior': 'aerospace-protomech',
  'protomech-warrior': 'aerospace-protomech',
  'aerospace-naval': 'aerospace-naval',
  'warrior-other': 'warrior-other',
}

export function resolveClanParentOrCasteAwards(operation: {
  packageId: ClanAffiliationPackageId | ClanCastePackageId
  choices?: Readonly<Record<string, string>>
}) {
  const awards: [LifeModuleDestination, number][] = []
  const award = (destination: LifeModuleDestination, xp: number) => awards.push([destination, xp])
  const consumedChoices: string[] = []
  if (operation.packageId === 'invading-clan') {
    award({ type: 'trait', traitId: 'trait.compulsion', displayName: 'Compulsion/Arrogance', parameters: { compulsion: 'Arrogance' } }, -50)
    award({ type: 'trait', traitId: 'trait.compulsion', displayName: 'Compulsion/Distrust of Inner Sphere', parameters: { compulsion: 'Distrust of Inner Sphere' } }, -100)
    award({ type: 'skill', address: { skillId: 'skill.interest', parameter: { kind: 'subskill', value: 'Clan Remembrance' } }, displayName: 'Interest/Clan Remembrance' }, 25)
    award({ type: 'skill', address: { skillId: 'skill.protocol', parameter: { kind: 'subskill', value: 'Clan' } }, displayName: 'Protocol/Clan' }, 25)
  } else if (operation.packageId === 'homeworld-clan') {
    award({ type: 'trait', traitId: 'trait.compulsion', displayName: 'Compulsion/Distrust of Inner Sphere', parameters: { compulsion: 'Distrust of Inner Sphere' } }, -100)
    award({ type: 'trait', traitId: 'trait.compulsion', displayName: 'Compulsion/Hate Invading Clans', parameters: { compulsion: 'Hate Invading Clans' } }, -100)
    award({ type: 'skill', address: { skillId: 'skill.interest', parameter: { kind: 'subskill', value: 'Clan Remembrance' } }, displayName: 'Interest/Clan Remembrance' }, 25)
    award({ type: 'skill', address: { skillId: 'skill.protocol', parameter: { kind: 'subskill', value: 'Clan' } }, displayName: 'Protocol/Clan' }, 25)
  } else if (operation.packageId === 'mechwarrior') {
    award({ type: 'attribute', attributeId: 'DEX' }, 75)
    award({ type: 'attribute', attributeId: 'RFL' }, 75)
    award({ type: 'attribute', attributeId: 'WIL' }, 75)
    award({ type: 'attribute', attributeId: 'CHA' }, -25)
    award({ type: 'attribute', attributeId: 'EDG' }, -50)
    award({ type: 'trait', traitId: 'trait.fit', displayName: 'Fit' }, 25)
    award({ type: 'trait', traitId: 'trait.impatient', displayName: 'Impatient' }, -50)
  } else if (operation.packageId === 'scientist' || operation.packageId === 'technician' || operation.packageId === 'merchant' || operation.packageId === 'laborer') {
    const choices = operation.choices ?? {}
    const selected = (id: string): string => {
      const value = choices[id]?.trim()
      if (!value) throw new Error(`Required Clan caste choice is unresolved: ${id}`)
      return value
    }
    const casteAwards: Record<string, readonly [LifeModuleDestination, number][]> = {
      scientist: [
        [{ type: 'attribute', attributeId: 'STR' }, -50], [{ type: 'attribute', attributeId: 'INT' }, 100],
        [{ type: 'trait', traitId: 'trait.compulsion', displayName: 'Compulsion/Arrogance', parameters: { compulsion: 'Arrogance' } }, -25],
        [{ type: 'trait', traitId: 'trait.patient', displayName: 'Patient' }, 100], [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, -25],
      ],
      technician: [
        [{ type: 'attribute', attributeId: 'DEX' }, 100], [{ type: 'attribute', attributeId: 'INT' }, 20], [{ type: 'attribute', attributeId: 'CHA' }, -50],
        [{ type: 'trait', traitId: 'trait.patient', displayName: 'Patient' }, 100], [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, -75],
      ],
      merchant: [
        [{ type: 'attribute', attributeId: 'BOD' }, -50], [{ type: 'attribute', attributeId: 'INT' }, 25], [{ type: 'attribute', attributeId: 'CHA' }, 75],
        [{ type: 'trait', traitId: 'trait.gregarious', displayName: 'Gregarious' }, 100], [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, -75],
        [{ type: 'skill', address: { skillId: 'skill.appraisal' }, displayName: 'Appraisal' }, 10], [{ type: 'skill', address: { skillId: 'skill.negotiation' }, displayName: 'Negotiation' }, 15], [{ type: 'skill', address: { skillId: 'skill.streetwise', parameter: { kind: 'subskill', value: 'Clan' } }, displayName: 'Streetwise/Clan' }, 15],
      ],
      laborer: [
        [{ type: 'attribute', attributeId: 'BOD' }, 100], [{ type: 'attribute', attributeId: 'STR' }, 125], [{ type: 'attribute', attributeId: 'DEX' }, 50], [{ type: 'attribute', attributeId: 'RFL' }, 50], [{ type: 'attribute', attributeId: 'INT' }, -50], [{ type: 'attribute', attributeId: 'CHA' }, -50],
        [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, -125],
      ],
    }
    for (const [destination, xp] of casteAwards[operation.packageId]) award(destination, xp)
    const openChoices = clanCasteChoices(operation.packageId)
    for (const id of Object.keys(operation.choices ?? {})) {
      if (!openChoices.some((choice) => choice.id === id)) throw new Error(`Unknown Clan caste choice: ${id}`)
    }
    for (const { id, xp, skillId: family } of openChoices) {
      const subject = resolveClanCasteSubject(family, selected(id))
      const displayName = `${family.slice('skill.'.length).replace(/^./, (c) => c.toUpperCase())}/${subject}`
      award({ type: 'skill', address: { skillId: family, parameter: { kind: 'subskill', value: subject } }, displayName }, xp)
      consumedChoices.push(`${id} → ${displayName} (+${xp} XP)`)
    }
  } else if (operation.packageId === 'elemental' || operation.packageId === 'elemental-advanced' || operation.packageId === 'aerospace-naval' || operation.packageId === 'aerospace-protomech' || operation.packageId === 'warrior-other') {
    const awards: Record<string, readonly [LifeModuleDestination, number][]> = {
      elemental: [
        [{ type: 'attribute', attributeId: 'BOD' }, 125], [{ type: 'attribute', attributeId: 'STR' }, 125], [{ type: 'attribute', attributeId: 'DEX' }, -75], [{ type: 'attribute', attributeId: 'CHA' }, -75],
        [{ type: 'skill', address: { skillId: 'skill.martial-arts' }, displayName: 'Martial Arts' }, 25],
      ],
      'elemental-advanced': [
        [{ type: 'attribute', attributeId: 'BOD' }, 200], [{ type: 'attribute', attributeId: 'STR' }, 175], [{ type: 'attribute', attributeId: 'DEX' }, -100], [{ type: 'attribute', attributeId: 'RFL' }, -75], [{ type: 'attribute', attributeId: 'CHA' }, -100], [{ type: 'attribute', attributeId: 'EDG' }, -100],
        [{ type: 'trait', traitId: 'trait.patient', displayName: 'Patient' }, 25], [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, 100],
      ],
      'aerospace-naval': [
        [{ type: 'attribute', attributeId: 'BOD' }, -50], [{ type: 'attribute', attributeId: 'STR' }, -50], [{ type: 'attribute', attributeId: 'DEX' }, 125], [{ type: 'attribute', attributeId: 'RFL' }, 125], [{ type: 'attribute', attributeId: 'INT' }, 50], [{ type: 'attribute', attributeId: 'CHA' }, -25], [{ type: 'attribute', attributeId: 'EDG' }, -100],
        [{ type: 'trait', traitId: 'trait.compulsion', displayName: 'Compulsion/Arrogance', parameters: { compulsion: 'Arrogance' } }, -100], [{ type: 'trait', traitId: 'trait.patient', displayName: 'Patient' }, 75], [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, 75],
      ],
      'aerospace-protomech': [
        [{ type: 'attribute', attributeId: 'BOD' }, -50], [{ type: 'attribute', attributeId: 'STR' }, -50], [{ type: 'attribute', attributeId: 'DEX' }, 150], [{ type: 'attribute', attributeId: 'RFL' }, 150], [{ type: 'attribute', attributeId: 'CHA' }, -25], [{ type: 'attribute', attributeId: 'EDG' }, -25],
        [{ type: 'trait', traitId: 'trait.fit', displayName: 'Fit' }, 25], [{ type: 'trait', traitId: 'trait.impatient', displayName: 'Impatient' }, -50],
      ],
      'warrior-other': [
        [{ type: 'attribute', attributeId: 'BOD' }, 75], [{ type: 'attribute', attributeId: 'STR' }, 50], [{ type: 'attribute', attributeId: 'DEX' }, 50], [{ type: 'attribute', attributeId: 'RFL' }, 50], [{ type: 'attribute', attributeId: 'CHA' }, -25],
        [{ type: 'trait', traitId: 'trait.reputation', displayName: 'Reputation' }, -75],
      ],
    }
    for (const [destination, xp] of awards[operation.packageId]) award(destination, xp)
  } else {
    throw new Error(`Caste package awards require a source-defined concrete choice bundle: ${operation.packageId}`)
  }
  return { awards, consumedChoices }
}
