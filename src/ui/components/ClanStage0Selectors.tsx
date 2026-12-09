import { useMemo, useState } from 'react'
import { evaluateClanStage0Eligibility } from '../../domain/character/clanStage0Eligibility'
import { HOMEWORLD_CLAN_DISPLAY_NAMES, HOMEWORLD_CLAN_IDS, INVADING_CLAN_DISPLAY_NAMES, INVADING_CLAN_IDS, CLAN_CASTE_DISPLAY_NAMES, CLAN_CASTE_IDS, isClanSubAffiliationId, type ClanWarriorIdentity, type ClanCasteId, type ClanSubAffiliationCategory } from '../../domain/character/clanIdentity'
import { updateClanStage0Draft } from './clanStage0SelectorsModel'

import { PHENOTYPE_DEFINITIONS, type PhenotypeId } from '../../domain/character/phenotypes'

export type ClanWarriorSelectorId = ClanWarriorIdentity
export type ClanPhenotypeSelectorId = PhenotypeId

export interface ClanStage0DraftSelection {
  category: ClanSubAffiliationCategory | ''
  clanId: string
  caste: ClanCasteId | ''
  warriorIdentity: ClanWarriorSelectorId | ''
  phenotypeId: ClanPhenotypeSelectorId | ''
}

interface ClanStage0SelectorsProps {
  value?: ClanStage0DraftSelection
  onChange?: (value: ClanStage0DraftSelection) => void
  testOnly?: boolean
}

const EMPTY: ClanStage0DraftSelection = { category: '', clanId: '', caste: '', warriorIdentity: '', phenotypeId: '' }
const WARRIOR_OPTIONS: readonly { id: ClanWarriorSelectorId; label: string }[] = [
  { id: 'mechwarrior', label: 'MechWarrior' }, { id: 'elemental', label: 'Elemental' }, { id: 'elemental-advanced', label: 'Elemental-Advanced' },
  { id: 'aerospace-warrior', label: 'Aerospace Warrior' }, { id: 'protomech-warrior', label: 'ProtoMech Warrior' },
  { id: 'aerospace-naval', label: 'Aerospace-Naval' }, { id: 'warrior-other', label: 'Warrior Other' },
]
function isSupportedCategory(category: ClanStage0DraftSelection['category']): category is ClanSubAffiliationCategory { return category === 'invading-clan' || category === 'homeworld-clan' }

export function ClanStage0Selectors({ value, onChange, testOnly = true }: ClanStage0SelectorsProps) {
  const [internal, setInternal] = useState<ClanStage0DraftSelection>(value ?? EMPTY)
  const draft = value ?? internal
  const eligibility = useMemo(() => {
    if (!isSupportedCategory(draft.category) || !isClanSubAffiliationId(draft.clanId) || !draft.caste || !draft.phenotypeId || (draft.caste === 'warrior' && !draft.warriorIdentity)) return null
    return evaluateClanStage0Eligibility({
      category: draft.category, clanId: draft.clanId, caste: draft.caste, phenotypeId: draft.phenotypeId,
      warriorIdentity: draft.warriorIdentity || undefined,
    })
  }, [draft])
  function update(patch: Partial<ClanStage0DraftSelection>) {
    const next = updateClanStage0Draft(draft, patch)
    setInternal(next); onChange?.(next)
  }
  if (!testOnly) return null
  return <section className="stage0-clan-selectors" aria-labelledby="stage0-clan-heading" data-testid="clan-stage0-selectors">
    <header><p className="eyebrow">Internal selector preview</p><h3 id="stage0-clan-heading">Clan identity and caste</h3></header>
    <p>Clan creation remains unavailable in the public application. These bounded controls are for isolated selector verification only; no character package is committed.</p>
    <div className="stage0-choice-grid">
      <label htmlFor="stage0-clan-parent">Parent affiliation<select id="stage0-clan-parent" value={draft.category} onChange={(event) => update({ category: event.target.value as ClanStage0DraftSelection['category'] })}><option value="">Choose a parent…</option><option value="invading-clan">Invading Clan</option><option value="homeworld-clan">Homeworld Clan</option></select></label>
      <label htmlFor="stage0-clan-identity">Individual Clan<select id="stage0-clan-identity" disabled={!draft.category} value={draft.clanId} onChange={(event) => update({ clanId: event.target.value })}><option value="">Choose a Clan…</option>{draft.category === 'homeworld-clan' ? HOMEWORLD_CLAN_IDS.map((id) => <option key={id} value={id}>{HOMEWORLD_CLAN_DISPLAY_NAMES[id]}</option>) : draft.category === 'invading-clan' ? INVADING_CLAN_IDS.map((id) => <option key={id} value={id}>{INVADING_CLAN_DISPLAY_NAMES[id]}</option>) : null}</select></label>
      <label htmlFor="stage0-clan-caste">Primary caste<select id="stage0-clan-caste" disabled={!draft.clanId} value={draft.caste} onChange={(event) => update({ caste: event.target.value as ClanStage0DraftSelection['caste'] })}><option value="">Choose a caste…</option>{CLAN_CASTE_IDS.map((id) => <option key={id} value={id}>{CLAN_CASTE_DISPLAY_NAMES[id]}</option>)}</select></label>
      {draft.caste === 'warrior' && <label htmlFor="stage0-clan-warrior">Warrior sub-caste<select id="stage0-clan-warrior" value={draft.warriorIdentity} onChange={(event) => update({ warriorIdentity: event.target.value as ClanWarriorSelectorId })}><option value="">Choose a Warrior identity…</option>{WARRIOR_OPTIONS.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}</select></label>}
      <label htmlFor="stage0-clan-phenotype">Phenotype<select id="stage0-clan-phenotype" disabled={!draft.caste} value={draft.phenotypeId} onChange={(event) => update({ phenotypeId: event.target.value as ClanPhenotypeSelectorId })}><option value="">Choose a Phenotype…</option>{PHENOTYPE_DEFINITIONS.map((entry) => <option key={entry.id} value={entry.id}>{entry.displayName}</option>)}</select></label>
    </div>
    {eligibility && <div role="status" aria-live="polite"><strong>{eligibility.status}</strong>{eligibility.reasons.map((reason) => <p key={reason}>{reason}</p>)}</div>}
    {!eligibility && <p role="status">Complete the available selections to evaluate the bounded eligibility contract.</p>}
  </section>
}
