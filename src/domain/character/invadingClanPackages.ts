import type { LifeModuleDestination } from '../lifeModules/model'
import { openSkillSubjectDestination } from '../skillFields/openSkillSubjects'
import { clanSubAffiliationIdentity, INVADING_CLAN_IDS, type InvadingClanId } from './clanIdentity'

interface InvadingClanAward {
  id: string
  xp: number
  destination: LifeModuleDestination
}

interface InvadingClanChoice {
  id: string
  allowedSkills: readonly string[]
  xp: number
}

const attribute = (attributeId: string, xp: number): InvadingClanAward => ({
  id: attributeId.toLowerCase(), xp, destination: { type: 'attribute', attributeId },
})
const trait = (id: string, traitId: string, displayName: string, xp: number, parameters?: Record<string, string>): InvadingClanAward => ({
  id, xp, destination: { type: 'trait', traitId, displayName, ...(parameters ? { parameters } : {}) },
})
const skill = (id: string, skillId: string, name: string, xp: number, subject?: string): InvadingClanAward => ({
  id, xp, destination: {
    type: 'skill', address: { skillId, ...(subject ? { parameter: { kind: 'subskill', value: subject } } : {}) },
    displayName: subject ? `${name}/${subject}` : name,
  },
})
const protocol = (clan: string, xp: number) => skill('protocol', 'skill.protocol', 'Protocol', xp, clan)
const compulsion = (id: string, subject: string, xp: number) => trait(id, 'trait.compulsion', `Compulsion/${subject}`, xp, { compulsion: subject })

const FIXED_AWARDS: Readonly<Record<InvadingClanId, readonly InvadingClanAward[]>> = {
  'diamond-shark': [
    attribute('STR', -45), attribute('INT', 25), attribute('EDG', -50),
    trait('connections', 'trait.connections', 'Connections', 25),
    trait('equipped', 'trait.equipped', 'Equipped', 25),
    trait('wealth', 'trait.wealth', 'Wealth', 30),
    skill('negotiation', 'skill.negotiation', 'Negotiation', 20),
    skill('perception', 'skill.perception', 'Perception', 10), protocol('Diamond Shark', 10),
  ],
  'ghost-bear': [
    attribute('STR', 25), attribute('BOD', 25),
    compulsion('hate-hells-horses', "Hate Hell's Horses", -25),
    trait('exceptional-str', 'trait.exceptional-attribute', 'Exceptional Attribute/STR', 50, { attribute: 'STR' }),
    trait('slow-learner', 'trait.slow-learner', 'Slow Learner', -50),
    protocol('Ghost Bear', 10), skill('streetwise', 'skill.streetwise', 'Streetwise', 5, 'Rasalhague'),
  ],
  'hells-horses': [
    attribute('STR', 25), attribute('BOD', 25), compulsion('hate-ghost-bears', 'Hate Ghost Bears', -25),
    trait('introvert', 'trait.introvert', 'Introvert', -30),
    skill('melee-weapons', 'skill.melee-weapons', 'Melee Weapons', 10),
    skill('navigation', 'skill.navigation', 'Navigation', 15, 'Ground'), protocol("Hell's Horses", 15),
    skill('survival', 'skill.survival', 'Survival', 15, 'Desert'),
  ],
  'jade-falcon': [
    attribute('WIL', 25), compulsion('falcon-pride', 'Falcon Pride', -75),
    compulsion('hate-steel-vipers', 'Hate Steel Vipers', -50),
    trait('reputation', 'trait.reputation', 'Reputation', 100),
    skill('acting', 'skill.acting', 'Acting', 10),
    skill('martial-arts', 'skill.martial-arts', 'Martial Arts', 15), protocol('Jade Falcon', 15),
    skill('survival', 'skill.survival', 'Survival', 10, 'Forests'),
  ],
  'nova-cat': [
    attribute('EDG', 120), trait('enemy-clans', 'trait.enemy', 'Enemy/The Clans', -100, { enemy: 'The Clans' }),
    trait('enemy-draconis', 'trait.enemy', 'Enemy/Draconis Combine', -50, { enemy: 'Draconis Combine' }),
    trait('equipped', 'trait.equipped', 'Equipped', 50), trait('reputation', 'trait.reputation', 'Reputation', -100),
    trait('sixth-sense', 'trait.sixth-sense', 'Sixth Sense', 100),
    skill('vision-quest', 'skill.interest', 'Interest', 10, 'Nova Cat Vision Quest'),
    skill('japanese', 'skill.language', 'Language', 5, 'Japanese'),
    skill('draconis-protocol', 'skill.protocol', 'Protocol', 5, 'Draconis Combine'), protocol('Nova Cat', 10),
  ],
  'snow-raven': [
    attribute('INT', 20), compulsion('raven-pride', 'Raven Pride', -50),
    trait('connections', 'trait.connections', 'Connections', 50),
    skill('negotiation', 'skill.negotiation', 'Negotiation', 10), protocol('Snow Raven', 10),
    skill('zero-g', 'skill.zero-g-operations', 'Zero-G Operations', 10),
  ],
  wolf: [
    attribute('INT', 25), attribute('WIL', 25), compulsion('wolf-pride', 'Wolf Pride', -50),
    trait('equipped', 'trait.equipped', 'Equipped', 50), trait('enemy', 'trait.enemy', 'Enemy', -100),
    trait('reputation', 'trait.reputation', 'Reputation', 70), protocol('Wolf', 10),
  ],
}

const WOLF_SKILLS = {
  Leadership: 'skill.leadership',
  Negotiation: 'skill.negotiation',
  Perception: 'skill.perception',
  Strategy: 'skill.strategy',
} as const
const WOLF_OPTIONS = ['Interest/Any', ...Object.keys(WOLF_SKILLS)]
const CHOICES: Partial<Record<InvadingClanId, readonly InvadingClanChoice[]>> = {
  'ghost-bear': [{ id: 'ghost-bear.art', allowedSkills: ['Art/Any'], xp: 10 }],
  wolf: ['one', 'two'].map((slot) => ({ id: `wolf.skills.${slot}`, allowedSkills: WOLF_OPTIONS, xp: 10 })),
}

export const INVADING_CLAN_PACKAGES = INVADING_CLAN_IDS.map((id) => ({
  identity: clanSubAffiliationIdentity(id),
  moduleCostXp: 0,
  fixedAwards: FIXED_AWARDS[id].map((award) => ({ ...award, id: `${id}.${award.id}` })),
  choices: CHOICES[id] ?? [],
}))

function choiceAward(choice: InvadingClanChoice, value: string): InvadingClanAward {
  const slash = value.indexOf('/')
  const family = slash < 0 ? value : value.slice(0, slash)
  const subject = slash < 0 ? undefined : value.slice(slash + 1)
  if (subject !== undefined && choice.allowedSkills.includes(`${family}/Any`) && subject.trim().toLowerCase() !== 'any') {
    const skillId = family === 'Art' ? 'skill.art' : 'skill.interest'
    const resolved = openSkillSubjectDestination(skillId, subject)
    return skill(choice.id, skillId, family, choice.xp, resolved.parameter!.value)
  }
  if (choice.allowedSkills.includes(value) && Object.hasOwn(WOLF_SKILLS, value)) {
    return skill(choice.id, WOLF_SKILLS[value as keyof typeof WOLF_SKILLS], value, choice.xp)
  }
  throw new Error(`Invalid Invading Clan choice for ${choice.id}: ${value}`)
}

export function resolveInvadingClanPackage(clanId: InvadingClanId, choices: Readonly<Record<string, string>> = {}, completeness: 'required' | 'supplied' = 'required') {
  const pkg = INVADING_CLAN_PACKAGES.find((entry) => entry.identity.id === clanId)
  if (!pkg) throw new Error('Unknown Invading Clan package.')
  for (const id of Object.keys(choices)) {
    if (!pkg.choices.some((choice) => choice.id === id)) throw new Error(`Unknown Invading Clan choice: ${id}`)
  }
  const selectedSkills = new Set<string>()
  const activeChoices = completeness === 'required' ? pkg.choices : pkg.choices.filter(({ id }) => Object.hasOwn(choices, id))
  const selected = activeChoices.map((choice) => {
    const value = Object.hasOwn(choices, choice.id) && typeof choices[choice.id] === 'string' ? choices[choice.id].trim() : ''
    if (!value) throw new Error(`Required Invading Clan choice is unresolved: ${choice.id}`)
    const award = choiceAward(choice, value)
    if (award.destination.type !== 'skill') throw new Error('Invading Clan choices must resolve to Skills.')
    if (selectedSkills.has(award.destination.address.skillId)) throw new Error('Wolf requires two distinct listed Skills.')
    selectedSkills.add(award.destination.address.skillId)
    return award
  })
  return { pkg, awards: [...pkg.fixedAwards, ...selected], selected }
}
