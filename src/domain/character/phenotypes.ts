import type { CharacterDefinition, TraitLedgerEntry } from './model'
import { POINT_BUY_TRAITS } from '../pointBuy/catalog'

export interface PhenotypeDefinition {
  id: string
  displayName: string
  modifiers: Readonly<Record<string, number>>
  maximums: Readonly<Record<string, number>>
  bonusTraitIds: readonly string[]
  clanOnly: boolean
  fieldAptitude?: { id: string; associatedFieldIds: readonly string[]; tnModifier: -1 }
}

export const PHENOTYPE_DEFINITIONS = [
  { id: 'phenotype.normal-human', displayName: 'Normal Human', modifiers: {}, maximums: { STR: 8, BOD: 8, DEX: 8, RFL: 8, INT: 8, WIL: 8, CHA: 9, EDG: 9 }, bonusTraitIds: [], clanOnly: false },
  { id: 'phenotype.aerospace', displayName: 'Aerospace', modifiers: { STR: -1, BOD: -1, DEX: 2, RFL: 2 }, maximums: { STR: 7, BOD: 7, DEX: 9, RFL: 9, INT: 9, WIL: 8, CHA: 8, EDG: 8 }, bonusTraitIds: ['trait.g-tolerance', 'trait.glass-jaw', 'trait.field-aptitude.clan-fighter-pilot'], clanOnly: true, fieldAptitude: { id: 'field-aptitude.clan-fighter-pilot', associatedFieldIds: ['field.clan-aerospace-warrior'], tnModifier: -1 } },
  { id: 'phenotype.elemental', displayName: 'Elemental', modifiers: { STR: 2, BOD: 1, DEX: -1 }, maximums: { STR: 9, BOD: 9, DEX: 7, RFL: 8, INT: 8, WIL: 9, CHA: 8, EDG: 8 }, bonusTraitIds: ['trait.toughness', 'trait.field-aptitude.elemental'], clanOnly: true, fieldAptitude: { id: 'field-aptitude.elemental', associatedFieldIds: ['field.clan-elemental'], tnModifier: -1 } },
  { id: 'phenotype.mechwarrior', displayName: 'MechWarrior', modifiers: { DEX: 1, RFL: 1 }, maximums: { STR: 8, BOD: 8, DEX: 9, RFL: 9, INT: 8, WIL: 8, CHA: 9, EDG: 8 }, bonusTraitIds: ['trait.field-aptitude.clan-mechwarrior'], clanOnly: true, fieldAptitude: { id: 'field-aptitude.clan-mechwarrior', associatedFieldIds: ['field.clan-mechwarrior'], tnModifier: -1 } },
] as const satisfies readonly PhenotypeDefinition[]

export type PhenotypeId = typeof PHENOTYPE_DEFINITIONS[number]['id']

export function isPhenotypeId(value: unknown): value is PhenotypeId {
  return PHENOTYPE_DEFINITIONS.some(({ id }) => id === value)
}

export const NORMAL_HUMAN_PHENOTYPE_ID = 'phenotype.normal-human'

export function getPhenotypeDefinition(id: string): PhenotypeDefinition | undefined {
  return PHENOTYPE_DEFINITIONS.find((entry) => entry.id === id)
}

export function phenotypeForCharacter(character: Pick<CharacterDefinition, 'phenotypeId'>): PhenotypeDefinition {
  return getPhenotypeDefinition(character.phenotypeId) ?? PHENOTYPE_DEFINITIONS[0]
}

export function phenotypeFieldAptitude(phenotypeId: string): PhenotypeDefinition['fieldAptitude'] {
  return getPhenotypeDefinition(phenotypeId)?.fieldAptitude
}

export const CLAN_PHENOTYPE_SOURCE = {
  sourceId: 'atow-core-corrected-third', edition: 'Corrected Third Printing', page: 122, ruleId: 'clan-phenotype-bonus',
} as const

export function phenotypeTraitGrant(phenotypeId: string, traitId: string) {
  if (!getPhenotypeDefinition(phenotypeId)?.bonusTraitIds.includes(traitId)) return undefined
  const trait = POINT_BUY_TRAITS.find(({ id }) => id === traitId)
  if (trait?.allowedTp.length === 1) return { displayName: trait.displayName, tp: trait.allowedTp[0] }
}

export function phenotypeGrantedTraitPoints(character: CharacterDefinition, entry: TraitLedgerEntry): number | undefined {
  if (character.clanBirthOrigin?.id !== 'trueborn' || Object.keys(entry.parameters).length !== 0) return undefined
  const grant = phenotypeTraitGrant(character.phenotypeId, entry.traitId)
  if (grant && entry.sourceAwards.some((award) => award.xp === 0 && character.provenance.some((origin) =>
    origin.id === award.provenanceId && origin.kind === 'published' && origin.source?.ruleId === CLAN_PHENOTYPE_SOURCE.ruleId
    && origin.source.sourceId === CLAN_PHENOTYPE_SOURCE.sourceId && origin.source.page === CLAN_PHENOTYPE_SOURCE.page))) {
    return grant.tp
  }
}
