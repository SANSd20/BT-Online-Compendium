import { isClanBirthOrigin, isClanWarriorIdentity, type ClanBirthOrigin, type ClanCasteId, type ClanSubAffiliationId, type ClanWarriorIdentity } from './clanIdentity'
import { isPhenotypeId, NORMAL_HUMAN_PHENOTYPE_ID, type PhenotypeId } from './phenotypes'

interface ClanWarriorEligibilityInput {
  clanId?: ClanSubAffiliationId
  caste: ClanCasteId
  phenotypeId: string
  warriorIdentity?: ClanWarriorIdentity
  birthOrigin?: ClanBirthOrigin
}

const WARRIOR_PHENOTYPES: Partial<Record<ClanWarriorIdentity, PhenotypeId>> = {
  mechwarrior: 'phenotype.mechwarrior',
  elemental: 'phenotype.elemental',
  'elemental-advanced': 'phenotype.elemental',
  'aerospace-warrior': 'phenotype.aerospace',
  'protomech-warrior': 'phenotype.aerospace',
  'aerospace-naval': 'phenotype.aerospace',
}

const FREEBORN_SPECIALIST_IDENTITIES: readonly ClanWarriorIdentity[] = ['mechwarrior', 'elemental', 'aerospace-warrior']

export function clanWarriorEligibility(input: ClanWarriorEligibilityInput) {
  const { clanId, caste, phenotypeId, warriorIdentity, birthOrigin } = input
  const invalid: string[] = []
  const gated: string[] = []
  if (!isPhenotypeId(phenotypeId)) invalid.push('Phenotype is not canonical.')
  if (birthOrigin !== undefined && !isClanBirthOrigin(birthOrigin)) invalid.push('Clan birth origin must be canonical Trueborn or Freeborn.')
  if (birthOrigin === 'trueborn' && caste !== 'warrior') invalid.push('Trueborn Clan characters begin life in the Warrior caste (p. 109).')
  if (birthOrigin === 'trueborn' && phenotypeId === NORMAL_HUMAN_PHENOTYPE_ID) invalid.push('Trueborn Clan characters require a special Phenotype (pp. 109, 121).')
  if (birthOrigin === 'freeborn' && phenotypeId !== NORMAL_HUMAN_PHENOTYPE_ID) invalid.push('Freeborn Clan characters use the Normal Human Phenotype (p. 121).')
  if (clanId === 'ghost-bear' && phenotypeId === 'phenotype.aerospace') invalid.push('Ghost Bear cannot select the Aerospace Phenotype (p. 69).')
  if (caste === 'warrior') {
    if (!isClanWarriorIdentity(warriorIdentity)) invalid.push('Warrior caste requires a canonical Warrior identity.')
    else {
      const required = WARRIOR_PHENOTYPES[warriorIdentity]
      const expectedPhenotype = birthOrigin === 'freeborn' && FREEBORN_SPECIALIST_IDENTITIES.includes(warriorIdentity)
        ? NORMAL_HUMAN_PHENOTYPE_ID : required
      if (expectedPhenotype && phenotypeId !== expectedPhenotype) invalid.push(`${warriorIdentity} requires ${expectedPhenotype}.`)
      if (warriorIdentity === 'elemental-advanced' && clanId !== 'ghost-bear' && clanId !== 'hells-horses') invalid.push("Elemental-Advanced is restricted to Ghost Bear or Hell's Horses (p. 69).")
      if (warriorIdentity === 'aerospace-naval' && clanId !== 'snow-raven') invalid.push('Aerospace-Naval is restricted to Snow Raven (p. 69).')
      if (birthOrigin === 'freeborn' && clanId === 'ghost-bear' && warriorIdentity === 'aerospace-warrior') {
        gated.push('Freeborn Ghost Bear Aerospace remains gated pending source interpretation.')
      }
      if (warriorIdentity === 'protomech-warrior') gated.push('ProtoMech Warrior remains gated by CL0-D-EX01: Aerospace Phenotype Glass Jaw conflicts with Trueborn Sibko.')
    }
    if (clanId === 'steel-viper' && birthOrigin === 'freeborn') {
      if (warriorIdentity === 'warrior-other') invalid.push('Steel Viper Warrior sub-castes require Trueborn. Freeborn Warrior Other remains closed pending a separate interpretation of p. 69.')
      else invalid.push('Steel Viper Warrior sub-castes require Trueborn birth origin (p. 69).')
    }
    if (clanId === 'ghost-bear' && phenotypeId === 'phenotype.mechwarrior') gated.push('Ghost Bear MechWarrior Phenotype requires a Fighter Pilot Field Aptitude substitution (p. 69). The current contract cannot select it.')
  } else if (warriorIdentity !== undefined) invalid.push('A Warrior identity requires the Warrior caste.')
  return { invalid, gated, missingOrigin: birthOrigin === undefined }
}
