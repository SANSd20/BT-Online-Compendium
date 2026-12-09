import type { ClanStage0DraftSelection } from './ClanStage0Selectors'

export function updateClanStage0Draft(draft: ClanStage0DraftSelection, patch: Partial<ClanStage0DraftSelection>): ClanStage0DraftSelection {
  const next = { ...draft, ...patch }
  if (patch.category && patch.category !== draft.category) next.clanId = ''
  if (patch.caste && patch.caste !== 'warrior') next.warriorIdentity = ''
  if (patch.warriorIdentity && patch.warriorIdentity !== draft.warriorIdentity && patch.warriorIdentity !== 'aerospace-warrior') next.phenotypeId = patch.warriorIdentity === 'elemental' || patch.warriorIdentity === 'elemental-advanced' ? 'phenotype.elemental' : next.phenotypeId
  return next
}
