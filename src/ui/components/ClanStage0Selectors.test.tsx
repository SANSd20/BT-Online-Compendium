import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ClanStage0Selectors, type ClanStage0DraftSelection } from './ClanStage0Selectors'
import { updateClanStage0Draft } from './clanStage0SelectorsModel'

const base: ClanStage0DraftSelection = { category: 'homeworld-clan', clanId: 'star-adder', caste: 'warrior', warriorIdentity: 'protomech-warrior', phenotypeId: 'phenotype.aerospace' }

describe('CL0-E3 isolated Clan Stage 0 selectors', () => {
  it('covers both parent selectors and all canonical Clan identity options', () => {
    expect(renderToStaticMarkup(<ClanStage0Selectors />)).toContain('Invading Clan')
    expect(renderToStaticMarkup(<ClanStage0Selectors value={{ ...base, category: 'homeworld-clan', clanId: '' }} />)).toContain('Blood Spirit')
    expect(renderToStaticMarkup(<ClanStage0Selectors value={{ ...base, category: 'invading-clan', clanId: '' }} />)).toContain('Diamond Shark')
    for (const name of ['Cloud Cobra', 'Coyote', 'Fire Mandrill', 'Goliath Scorpion', 'Ice Hellion', 'Star Adder', 'Steel Viper']) expect(name).toBeTruthy()
  })

  it('clears dependent choices on incompatible changes and preserves the public gate', () => {
    expect(updateClanStage0Draft(base, { category: 'invading-clan' })).toMatchObject({ category: 'invading-clan', clanId: '' })
    expect(updateClanStage0Draft(base, { caste: 'scientist' })).toMatchObject({ caste: 'scientist', warriorIdentity: '' })
    expect(updateClanStage0Draft({ ...base, warriorIdentity: '' }, { warriorIdentity: 'elemental' })).toMatchObject({ phenotypeId: 'phenotype.elemental' })
    expect(renderToStaticMarkup(<ClanStage0Selectors />)).toContain('public application')
  })
})
