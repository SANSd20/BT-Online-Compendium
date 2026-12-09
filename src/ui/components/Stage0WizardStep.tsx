import type { ReactNode } from 'react'
import { CAPELLAN_COMMONALITY_CONTEXT, FREE_RASALHAGUE_REPUBLIC_CONTEXT, RASALHAGUE_CLAN_WAR_EXPATRIATE_ID, DRACONIS_COMBINE_CONTEXT, DRACONIS_DIERON_ID, DRACONIS_AZAMI_ID, FEDERATED_SUNS_CAPELLAN_MARCH_CONTEXT, FEDERATED_SUNS_DRACONIS_MARCH_CONTEXT, FEDERATED_SUNS_OUTBACK_CONTEXT, INDEPENDENT_ID, INDEPENDENT_TORTUGA_ID, getBirthAffiliationOptions, getBirthSubAffiliationOptions, getLifeModuleLanguageSelectorOptions, getNearestStateOptions, SUPPORTED_LIFE_MODULE_AFFILIATION_CONTEXTS, type OrderAffiliationSelection } from '../../domain/lifeModules/affiliations'
import { LIFE_MODULE_CATALOG } from '../../domain/lifeModules/catalog'
import { POINT_BUY_SKILLS } from '../../domain/pointBuy/catalog'
import { TECHNICIAN_SUBSKILLS } from '../../domain/skillFields/catalog'
import { APPROVED_ART_ANY_SUBJECTS } from '../../domain/skillFields/openSkillSubjects'
import { validateOpenSkillSubject } from '../../domain/skillFields/openSkillSubjects'

const SURVIVAL_SUBJECT_OPTIONS = ['Arctic', 'Desert', 'Forest', 'Jungle', 'Mountain', 'Ocean', 'Steppe'] as const
import { controlStatus, controlStatusProps } from './controlStatus'
import { Stage0UniversalStep } from './Stage0UniversalStep'

interface Stage0WizardStepProps {
  phase: 'stage-0-universal' | 'stage-0-affiliation'
  affiliationContext: string
  subAffiliation?: string
  birthAffiliationId: string
  affiliationLanguage: string
  secondaryLanguage: string
  davionNaturalAptitude: string
  davionArt: string
  survivalSubject: string
  independentChoices?: Record<string, string>
  draconisTraitChoice?: string
  draconisWeaponChoice?: string
  draconisLanguageSubject?: string
  draconisArtSubject?: string
  terranAttributeOne?: string
  terranAttributeTwo?: string
  terranLanguageOne?: string
  terranLanguageTwo?: string
  terranSkillOne?: string
  terranSkillTwo?: string
  terranSkillThree?: string
  terranSkillFour?: string
  terranTraitOne?: string
  terranTraitTwo?: string
  orderAffiliation: OrderAffiliationSelection
  orderSelectorOpen?: boolean
  orderNearestStateContext: string
  orderSecondaryLanguage: string
  orderTechnicianSubskill: string
  onBirthAffiliationChange: (value: string) => void
  onContextChange: (value: string) => void
  onSubAffiliationChange?: (value: string) => void
  onLanguageChange: (value: string) => void
  onSecondaryLanguageChange: (value: string) => void
  onDavionNaturalAptitudeChange: (value: string) => void
  onDavionArtChange: (value: string) => void
  onSurvivalSubjectChange: (value: string) => void
  onIndependentChoiceChange?: (key: string, value: string) => void
  onDraconisTraitChoiceChange?: (value: string) => void
  onDraconisWeaponChoiceChange?: (value: string) => void
  onDraconisLanguageSubjectChange?: (value: string) => void
  onDraconisArtSubjectChange?: (value: string) => void
  onTerranChoiceChange?: (key: string, value: string) => void
  onOrderAffiliationChange: (value: OrderAffiliationSelection) => void
  onOrderSelectorOpenChange?: (value: boolean) => void
  onOrderNearestStateChange: (value: string) => void
  onOrderSecondaryLanguageChange: (value: string) => void
  onOrderTechnicianSubskillChange: (value: string) => void
  onApplyUniversal: () => void
  onApplyAffiliation: () => void
  accumulatedValues?: ReactNode
  previewFailed?: boolean
  clanSelectors?: ReactNode
  clanContinuationBlocked?: boolean
}

export function Stage0WizardStep(props: Stage0WizardStepProps) {
  const universalComplete = props.phase === 'stage-0-affiliation'
  const context = SUPPORTED_LIFE_MODULE_AFFILIATION_CONTEXTS.find((entry) => entry.id === props.affiliationContext)
  const effectiveBirthAffiliationId = props.birthAffiliationId || context?.affiliationId || ''
  const effectiveOrderAffiliation = props.orderAffiliation ?? 'no'
  const birthAffiliations = getBirthAffiliationOptions()
  const birthSubs = getBirthSubAffiliationOptions(effectiveBirthAffiliationId).filter((entry) => entry.id !== DRACONIS_COMBINE_CONTEXT.id)
  const effectiveSubAffiliation = props.subAffiliation ?? 'no'
  const subSelected = effectiveSubAffiliation === context?.id
  const affiliationLanguages = context ? getLifeModuleLanguageSelectorOptions(context.affiliationLanguageSelector) : []
  const capellanSelected = context?.affiliationId === CAPELLAN_COMMONALITY_CONTEXT.affiliationId
  const capellanSpecialSelected = capellanSelected && subSelected && context?.id !== CAPELLAN_COMMONALITY_CONTEXT.id
  const davionSelected = context?.affiliationId === 'affiliation.federated-suns'
  const fwlSelected = context?.affiliationId === 'affiliation.free-worlds-league'
  const lyranSelected = context?.affiliationId === 'affiliation.lyran-alliance'
  const rasalhagueSelected = context?.affiliationId === FREE_RASALHAGUE_REPUBLIC_CONTEXT.affiliationId
  const terranSelected = context?.affiliationId === 'affiliation.terran'
  const independentSelected = context?.affiliationId === 'affiliation.independent'
  const independentChoices = props.independentChoices ?? {}
  const independentContextId = subSelected ? context?.id ?? INDEPENDENT_ID : INDEPENDENT_ID
  const independentModule = LIFE_MODULE_CATALOG.find((entry) => entry.id === independentContextId)
  const independentSkillChoices = independentModule?.awards.filter((award) => award.kind === 'modeled-skill-choice') ?? []
  const independentLanguageRequired = ['stage0.independent.generic', 'stage0.independent.pirate', 'stage0.independent.spacer', INDEPENDENT_TORTUGA_ID].includes(independentContextId)
  const independentNearestRequired = ['stage0.independent.generic', 'stage0.independent.pirate', 'stage0.independent.spacer'].includes(independentContextId)
  const independentNearest = getNearestStateOptions().find((entry) => entry.id === independentChoices.nearestStateContext)
  const independentLanguages = independentContextId === INDEPENDENT_TORTUGA_ID
    ? getLifeModuleLanguageSelectorOptions('independent-tortuga-languages')
    : independentNearest
      ? [...new Set([independentNearest.primaryLanguage, ...independentNearest.secondaryLanguages, ...getLifeModuleLanguageSelectorOptions(independentNearest.affiliationLanguageSelector)])]
      : []
  const independentSkillOptions = (award: typeof independentSkillChoices[number]) => {
    const allowed = award.allowedDestinationKeys
    const values = allowed ?? POINT_BUY_SKILLS.filter((entry) => !entry.parameter).map((entry) => `${entry.id}/`)
    return values.map((value) => {
      const [skill, subject] = value.split('/')
      return { value: subject ? `${skill}|${subject}` : skill, label: subject ? `${skill.replace('skill.', '')}/${subject}` : skill.replace('skill.', '') }
    })
  }
  const independentChoicesReady = independentSelected && independentSkillChoices.every((award) => Boolean(independentChoices[award.id])) && (!independentNearestRequired || Boolean(independentNearest)) && (!independentLanguageRequired || Boolean(independentChoices.independentSecondaryLanguage && independentLanguages.includes(independentChoices.independentSecondaryLanguage)))
  const lyranAlarionSelected = effectiveSubAffiliation === 'stage0.lyran-alliance.alarion'
  const rasalhagueExpatriateSelected = effectiveSubAffiliation === RASALHAGUE_CLAN_WAR_EXPATRIATE_ID
  const capellanMarchSelected = context?.id === FEDERATED_SUNS_CAPELLAN_MARCH_CONTEXT.id
  const draconisMarchSelected = context?.id === FEDERATED_SUNS_DRACONIS_MARCH_CONTEXT.id
  const outbackSelected = context?.id === FEDERATED_SUNS_OUTBACK_CONTEXT.id
  const draconisSelected = context?.affiliationId === DRACONIS_COMBINE_CONTEXT.affiliationId
  const draconisAzamiSelected = effectiveSubAffiliation === DRACONIS_AZAMI_ID
  const draconisDieronSelected = effectiveSubAffiliation === DRACONIS_DIERON_ID
  const outbackInterestSelected = outbackSelected && props.davionArt.startsWith('Interest/')
  const secondaryLanguages = capellanSelected ? getLifeModuleLanguageSelectorOptions(context?.subAffiliationName === 'Victoria Commonality' ? 'any-language' : context?.subAffiliationName === 'St. Ives Commonality' ? 'federated-suns-languages' : context?.subAffiliationName === 'Liao Commonality' ? 'capellan-liao-language' : CAPELLAN_COMMONALITY_CONTEXT.secondaryLanguageSelector) : []
  // The order-affiliation rules are source-backed and available through the
  // bounded explicit-choice Stage 0 workflow.
  const orderSelectionAvailable = true
  const orderSelected = orderSelectionAvailable && effectiveOrderAffiliation !== 'no'
  const orderSelectorOpen = orderSelectionAvailable && (props.orderSelectorOpen || orderSelected)
  const nearestState = getNearestStateOptions().find((entry) => entry.id === props.orderNearestStateContext)
  const nearestLanguages = nearestState ? getLifeModuleLanguageSelectorOptions(nearestState.affiliationLanguageSelector) : []
  const orderReady = !orderSelectorOpen ? true : Boolean(orderSelected && nearestState && nearestLanguages.includes(props.orderSecondaryLanguage) && TECHNICIAN_SUBSKILLS.includes(props.orderTechnicianSubskill as (typeof TECHNICIAN_SUBSKILLS)[number]))
  const terranSkills = [props.terranSkillOne, props.terranSkillTwo, props.terranSkillThree, props.terranSkillFour].filter(Boolean)
  const terranDependentLanguageReady = !['stage0.terran.martian-citizen', 'stage0.terran.venusian-citizen'].includes(context?.id ?? '') || Boolean(props.secondaryLanguage)
  const terranReady = !terranSelected || (Boolean(props.terranAttributeOne && props.terranAttributeTwo && props.terranLanguageOne && props.terranLanguageTwo) && props.terranAttributeOne !== props.terranAttributeTwo && props.terranLanguageOne !== props.terranLanguageTwo && terranDependentLanguageReady && (context?.id === 'stage0.terran' || Boolean(terranSkills.length)))
  const survivalSubjectValue = props.survivalSubject.startsWith('Survival/') ? props.survivalSubject.slice('Survival/'.length) : props.survivalSubject
  const survivalPreset = SURVIVAL_SUBJECT_OPTIONS.includes(survivalSubjectValue as (typeof SURVIVAL_SUBJECT_OPTIONS)[number]) ? survivalSubjectValue : ''
  const survivalOther = Boolean(props.survivalSubject) && !survivalPreset
  const survivalSubjectControl = (id: string, label: string) => <label htmlFor={id}>{label}
    <select id={id} value={survivalPreset || (survivalOther ? '__other__' : '')} onChange={(event) => props.onSurvivalSubjectChange(event.target.value === '__other__' ? '' : event.target.value)}>
      <option value="">Choose a Survival environment…</option>
      {SURVIVAL_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{`Survival/${subject === 'Forest' ? 'Forests' : subject}`}</option>)}
      <option value="__other__">Other (specify)</option>
    </select>
    {survivalOther && <input aria-label={`${label} other subject`} value={props.survivalSubject} placeholder="Enter a Survival environment." onChange={(event) => props.onSurvivalSubjectChange(event.target.value)} />}
  </label>
  const requirementDescriptionId = 'stage0-requirements-summary'
  const affiliationReady = Boolean(
    !props.previewFailed &&
    terranReady &&
    (!independentSelected || independentChoicesReady) &&
    context &&
    props.affiliationLanguage &&
    affiliationLanguages.includes(props.affiliationLanguage) &&
    (!lyranSelected || (['Combat Paralysis', 'Glass Jaw'].includes(props.draconisTraitChoice ?? 'Combat Paralysis') && (!lyranAlarionSelected || (Boolean(props.draconisLanguageSubject?.trim()) && Boolean(props.draconisArtSubject?.trim()))))) &&
    (draconisSelected ? ['Pain Resistance', 'Combat Sense'].includes(props.draconisTraitChoice ?? 'Pain Resistance') && ['Archery', 'Melee Weapons', 'Thrown Weapons/Blade'].includes(props.draconisWeaponChoice ?? 'Melee Weapons') && (!draconisAzamiSelected || validateOpenSkillSubject(props.survivalSubject).error === null) && (!draconisDieronSelected || (Boolean(props.draconisLanguageSubject?.trim()) && Boolean(props.draconisArtSubject?.trim()))) : capellanSelected ? (capellanSpecialSelected ? Boolean(props.draconisLanguageSubject?.trim()) && (context?.subAffiliationName !== 'Liao Commonality' || ['FedSuns', 'Lyran'].includes(props.davionNaturalAptitude)) && (!['Liao Commonality', 'St. Ives Commonality'].includes(context?.subAffiliationName ?? '') || Boolean(props.draconisArtSubject?.trim())) : secondaryLanguages.includes(props.secondaryLanguage)) : rasalhagueSelected ? Boolean(props.draconisArtSubject?.trim()) && (!rasalhagueExpatriateSelected || (Boolean(props.draconisLanguageSubject?.trim()) && ['Lyran', 'Draconis'].includes(props.draconisTraitChoice ?? ''))) : lyranSelected ? true : fwlSelected ? (getLifeModuleLanguageSelectorOptions('fwl-languages').includes(props.secondaryLanguage) && APPROVED_ART_ANY_SUBJECTS.includes(props.davionArt as (typeof APPROVED_ART_ANY_SUBJECTS)[number])) : independentSelected ? independentChoicesReady : davionSelected && ['Protocol', 'Strategy'].includes(props.davionNaturalAptitude) && (!subSelected || (outbackSelected ? Boolean(props.davionArt.trim()) && props.davionArt !== '__other__' && props.davionArt !== 'Interest/Other' && Boolean(props.survivalSubject.trim()) : draconisMarchSelected ? Boolean(props.davionArt.trim()) && props.davionArt !== '__other__' : capellanMarchSelected ? ['Cantonese', 'German', 'Mandarin Chinese', 'Russian', 'Spanish'].includes(props.davionArt) : APPROVED_ART_ANY_SUBJECTS.includes(props.davionArt as (typeof APPROVED_ART_ANY_SUBJECTS)[number]))) && orderReady
  ))
  const terranAffiliationReady = terranSelected ? terranReady : affiliationReady
  const continueDisabled = !terranAffiliationReady || props.clanContinuationBlocked === true
  return <div className={`stage0-package-stack${universalComplete ? ' stage0-affiliation-layout' : ''}`}>
    {!universalComplete && <section className="stage0-package-section current" aria-labelledby="stage0-universal-heading">
      <header className="stage0-package-heading">
        <div><p className="eyebrow">Mandatory baseline</p><h3 id="stage0-universal-heading">Universal Package</h3></div>
        <strong className="stage0-package-status">Legacy draft</strong>
      </header>
      <p className="stage0-package-pending">This pre-Slice-34 draft still needs its Universal compatibility step. Universal is not an affiliation.</p>
      <Stage0UniversalStep
        affiliationContext={props.affiliationContext}
        affiliationLanguage={props.affiliationLanguage}
        onContextChange={props.onContextChange}
        onLanguageChange={props.onLanguageChange}
        onApply={props.onApplyUniversal}
      />
    </section>}

    <section className={`stage0-package-section ${universalComplete ? 'current' : 'pending'}`} aria-labelledby="stage0-affiliation-heading">
      <header className="stage0-package-heading">
        <div><p className="eyebrow">Affiliation and sub-affiliation</p><h3 id="stage0-affiliation-heading">Affiliation Package</h3></div>
      </header>
      {universalComplete
        ? <div className="stage0-affiliation-form">
            <p>Choose the required affiliation and language. A sub-affiliation is optional; choosing No keeps the full affiliation cost without sub-affiliation awards.</p>
            <div className="stage0-affiliation-order-grid">
              <div className="stage0-birth-affiliation-region">
              <label htmlFor="stage0-affiliation">Affiliation
                <select id="stage0-affiliation" {...controlStatusProps(controlStatus({ required: true, resolved: Boolean(context) }), requirementDescriptionId)} value={effectiveBirthAffiliationId} onChange={(event) => props.onBirthAffiliationChange?.(event.target.value)}>
                  <option value="">Choose an affiliation…</option>
                  {birthAffiliations.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                </select>
              </label>
              <div className="stage0-birth-affiliation-details">
              <label htmlFor="stage0-affiliation-language">Affiliation language
                <select id="stage0-affiliation-language" {...controlStatusProps(controlStatus({ required: true, resolved: affiliationLanguages.includes(props.affiliationLanguage), disabled: !context }), requirementDescriptionId)} value={props.affiliationLanguage} disabled={!context} onChange={(event) => props.onLanguageChange(event.target.value)}>
                  <option value="">{context ? 'Choose a language…' : 'Choose a context first…'}</option>
                  {affiliationLanguages.map((language) => <option key={language}>{language}</option>)}
                </select>
              </label>
              <label htmlFor="stage0-affiliation-context">Affiliation Sub
                <select id="stage0-affiliation-context" {...controlStatusProps(controlStatus({ resolved: Boolean(effectiveBirthAffiliationId), disabled: !effectiveBirthAffiliationId }))} value={effectiveSubAffiliation} disabled={!effectiveBirthAffiliationId} onChange={(event) => props.onSubAffiliationChange?.(event.target.value)} title={subSelected ? context?.displayName : 'No sub-affiliation'}>
                  <option value="no">No Sub-affiliation</option>
                  {birthSubs.map((entry) => <option key={entry.id} value={entry.id}>{entry.subAffiliationName}</option>)}
                </select>
              </label>
              </div>
              </div>
              <div className="stage0-order-region">
                <fieldset className="stage0-order-fieldset">
                  <legend><label className="stage0-order-checkbox" htmlFor="stage0-order-enabled"><input id="stage0-order-enabled" type="checkbox" checked={orderSelectorOpen} disabled={!orderSelectionAvailable} onChange={(event) => { props.onOrderAffiliationChange(event.target.checked ? 'comstar' : 'no'); props.onOrderSelectorOpenChange?.(event.target.checked) }} /> ComStar or WoB</label></legend>
                  <div className={`order-affiliation-choices${orderSelectorOpen ? '' : ' is-disabled'}`}>
                    <label htmlFor="stage0-order-comstar"><input id="stage0-order-comstar" type="radio" name="stage0-order" value="comstar" checked={effectiveOrderAffiliation === 'comstar'} disabled={!orderSelectorOpen} onChange={() => props.onOrderAffiliationChange?.('comstar')} /> ComStar</label>
                    <label htmlFor="stage0-order-wob"><input id="stage0-order-wob" type="radio" name="stage0-order" value="word-of-blake" checked={effectiveOrderAffiliation === 'word-of-blake'} disabled={!orderSelectorOpen} onChange={() => props.onOrderAffiliationChange?.('word-of-blake')} /> Word of Blake</label>
                  </div>
                </fieldset>
              </div>
            </div>
            {props.accumulatedValues}
            <div className="stage0-contextual-stack">
            <section className="stage0-contextual-section stage0-affiliation-attributes">
              <h4>Affiliation Attributes</h4>
            {capellanSelected && <div className="stage0-secondary-action">
              <div><h4>{subSelected ? context?.displayName : 'Capellan Confederation'}</h4><p>150 XP · full affiliation cost{subSelected ? ' with the selected sub-affiliation package' : ' with no sub-affiliation awards'}.</p></div>
              <label htmlFor="stage0-secondary-language">Capellan secondary-language award
                <select id="stage0-secondary-language" {...controlStatusProps(controlStatus({ required: true, resolved: secondaryLanguages.includes(capellanSpecialSelected ? (props.draconisLanguageSubject ?? '') : props.secondaryLanguage) }), requirementDescriptionId)} value={capellanSpecialSelected ? (props.draconisLanguageSubject ?? '') : props.secondaryLanguage} onChange={(event) => capellanSpecialSelected ? props.onDraconisLanguageSubjectChange?.(event.target.value) : props.onSecondaryLanguageChange(event.target.value)}>
                  <option value="" disabled>Choose a secondary language…</option>
                  {secondaryLanguages.map((language) => <option key={language}>{language}</option>)}
                </select>
                <small>This award remains unresolved until you choose a listed language.</small>
              </label>
            </div>}
              {capellanSpecialSelected && <div className="stage0-secondary-action">
              {context?.subAffiliationName === 'Liao Commonality' && <label htmlFor="stage0-capellan-protocol">Liao Protocol destination<select id="stage0-capellan-protocol" value={props.davionNaturalAptitude} onChange={(event) => props.onDavionNaturalAptitudeChange(event.target.value)}><option value="">Choose a destination.</option><option>FedSuns</option><option>Lyran</option></select></label>}
              {(context?.subAffiliationName === 'Liao Commonality' || context?.subAffiliationName === 'St. Ives Commonality') && <label htmlFor="stage0-capellan-art">Art/Any subject<input id="stage0-capellan-art" value={props.draconisArtSubject ?? ''} placeholder="Enter an Art specialty." onChange={(event) => props.onDraconisArtSubjectChange?.(event.target.value)} /></label>}
            </div>}
            {draconisSelected && <div className="stage0-secondary-action">
              <div><h4>{subSelected ? context?.displayName : DRACONIS_COMBINE_CONTEXT.displayName}</h4><p>150 XP · source-defined Draconis Combine awards and required choices.</p></div>
              <div className="stage0-choice-grid">
                <label htmlFor="stage0-draconis-trait">Trait choice
                  <select id="stage0-draconis-trait" value={props.draconisTraitChoice ?? 'Pain Resistance'} onChange={(event) => props.onDraconisTraitChoiceChange?.(event.target.value)}><option>Pain Resistance</option><option>Combat Sense</option></select>
                </label>
                <label htmlFor="stage0-draconis-weapon">+10 Skill choice
                  <select id="stage0-draconis-weapon" value={props.draconisWeaponChoice ?? 'Melee Weapons'} onChange={(event) => props.onDraconisWeaponChoiceChange?.(event.target.value)}><option>Archery</option><option>Melee Weapons</option><option>Thrown Weapons/Blade</option></select>
                </label>
                {draconisAzamiSelected && survivalSubjectControl('stage0-draconis-survival', 'Azami Survival subject')}
                {draconisDieronSelected && <><label htmlFor="stage0-draconis-language">Dieron Language subject<input id="stage0-draconis-language" value={props.draconisLanguageSubject ?? ''} onChange={(event) => props.onDraconisLanguageSubjectChange?.(event.target.value)} placeholder="Enter a language." /></label><label htmlFor="stage0-draconis-art">Dieron Art subject<input id="stage0-draconis-art" value={props.draconisArtSubject ?? ''} onChange={(event) => props.onDraconisArtSubjectChange?.(event.target.value)} placeholder="Enter an Art specialty." /></label></>}
              </div>
            </div>}
            {davionSelected && <div className="stage0-secondary-action davion-choices">
              <div><h4>{subSelected ? context?.displayName : 'Federated Suns'}</h4><p>150 XP · full affiliation cost{subSelected ? ' with the selected March package' : ' with no sub-affiliation awards'}.</p></div>
              <div className="stage0-choice-grid">
                <label htmlFor="stage0-davion-aptitude">Natural Aptitude award
                  <select id="stage0-davion-aptitude" {...controlStatusProps(controlStatus({ required: true, resolved: ['Protocol', 'Strategy'].includes(props.davionNaturalAptitude) }), requirementDescriptionId)} value={props.davionNaturalAptitude} onChange={(event) => props.onDavionNaturalAptitudeChange(event.target.value)}>
                    <option value="">Choose an aptitude…</option><option>Protocol</option><option>Strategy</option>
                  </select>
                </label>
                {subSelected && !draconisMarchSelected && !outbackSelected && <label htmlFor="stage0-davion-art">{capellanMarchSelected ? 'Capellan March language award' : 'Crucis March Art award'}
                  <select id="stage0-davion-art" {...controlStatusProps(controlStatus({ required: true, resolved: capellanMarchSelected ? ['Cantonese', 'German', 'Mandarin Chinese', 'Russian', 'Spanish'].includes(props.davionArt) : APPROVED_ART_ANY_SUBJECTS.includes(props.davionArt as (typeof APPROVED_ART_ANY_SUBJECTS)[number]) }), requirementDescriptionId)} value={props.davionArt} onChange={(event) => props.onDavionArtChange(event.target.value)}>
                    <option value="">{capellanMarchSelected ? 'Choose a language…' : 'Choose a supported Art subskill…'}</option>{(capellanMarchSelected ? ['Cantonese', 'German', 'Mandarin Chinese', 'Russian', 'Spanish'] : APPROVED_ART_ANY_SUBJECTS).map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>}
                {subSelected && (draconisMarchSelected || outbackSelected) && <label htmlFor={outbackSelected ? 'stage0-davion-art-outback' : 'stage0-davion-art'}>{outbackSelected ? 'Outback Art/Any or Interest/Any subject' : 'Draconis March Art/Any subject'}
                  <select id={outbackSelected ? 'stage0-davion-art-outback' : 'stage0-davion-art'} {...controlStatusProps(controlStatus({ required: true, resolved: Boolean(props.davionArt.trim()) && props.davionArt !== '__other__' && props.davionArt !== 'Interest/Other' }), requirementDescriptionId)} value={outbackSelected && props.davionArt.startsWith('Art/') ? props.davionArt.slice('Art/'.length) : APPROVED_ART_ANY_SUBJECTS.includes(props.davionArt as (typeof APPROVED_ART_ANY_SUBJECTS)[number]) ? props.davionArt : props.davionArt === 'Interest/Other' || outbackInterestSelected ? '__interest_other__' : props.davionArt ? '__other__' : ''} onChange={(event) => props.onDavionArtChange(event.target.value === '__other__' || event.target.value === '__interest_other__' ? event.target.value === '__interest_other__' ? 'Interest/Other' : '__other__' : outbackSelected ? `Art/${event.target.value}` : event.target.value)}>
                    <option value="">Choose an Art specialty…</option>
                    {APPROVED_ART_ANY_SUBJECTS.map((subject) => <option key={subject} value={subject}>{`Art/${subject}`}</option>)}
                    {outbackSelected && <option value="__interest_other__">Interest/Other (specify)</option>}
                  </select>
                  {props.davionArt && !APPROVED_ART_ANY_SUBJECTS.includes(props.davionArt as (typeof APPROVED_ART_ANY_SUBJECTS)[number]) && <input id="stage0-davion-art-other" aria-label={outbackInterestSelected ? 'Other Interest subject' : 'Other Art specialty'} value={props.davionArt === '__other__' || props.davionArt === 'Interest/Other' ? '' : outbackInterestSelected ? props.davionArt.slice('Interest/'.length) : props.davionArt} placeholder={outbackInterestSelected ? 'Enter an Interest subject…' : 'Enter an Art specialty…'} onChange={(event) => props.onDavionArtChange(outbackInterestSelected ? `Interest/${event.target.value}` : event.target.value)} />}
                </label>}
                {subSelected && outbackSelected && survivalSubjectControl('stage0-survival', 'Outback Survival/Any subject')}
              </div>
            </div>}
            {fwlSelected && <div className="stage0-secondary-action fwl-choices">
              <div><h4>{context?.displayName}</h4><p>{subSelected ? 'Free Worlds League parent and sub-affiliation awards; choose the source-defined secondary language and Art/Any subject.' : '150 XP · choose the source-defined secondary language and Art/Any subject.'}</p></div>
              {<div className="stage0-choice-grid">
                <label htmlFor="stage0-fwl-secondary-language">FWL secondary language
                  <select id="stage0-fwl-secondary-language" {...controlStatusProps(controlStatus({ required: true, resolved: getLifeModuleLanguageSelectorOptions('fwl-languages').includes(props.secondaryLanguage) }), requirementDescriptionId)} value={props.secondaryLanguage} onChange={(event) => props.onSecondaryLanguageChange(event.target.value)}><option value="">Choose a language…</option>{getLifeModuleLanguageSelectorOptions('fwl-languages').map((language) => <option key={language}>{language}</option>)}</select>
                </label>
                <label htmlFor="stage0-fwl-art">FWL Art/Any subject
                  <select id="stage0-fwl-art" {...controlStatusProps(controlStatus({ required: true, resolved: APPROVED_ART_ANY_SUBJECTS.includes(props.davionArt as (typeof APPROVED_ART_ANY_SUBJECTS)[number]) }), requirementDescriptionId)} value={props.davionArt} onChange={(event) => props.onDavionArtChange(event.target.value)}><option value="">Choose an Art specialty…</option>{APPROVED_ART_ANY_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}</select>
                </label>
              </div>}
            </div>}
            {lyranSelected && <div className="stage0-secondary-action lyran-choices"><div><h4>{context?.displayName}</h4><p>150 XP · choose the source-defined Lyran Trait and any required province subjects.</p></div><div className="stage0-choice-grid"><label htmlFor="stage0-lyran-trait">Trait choice<select id="stage0-lyran-trait" value={props.draconisTraitChoice ?? 'Combat Paralysis'} onChange={(event) => props.onDraconisTraitChoiceChange?.(event.target.value)}><option>Combat Paralysis</option><option>Glass Jaw</option></select></label>{lyranAlarionSelected && <><label htmlFor="stage0-lyran-interest">Interest/Any subject<input id="stage0-lyran-interest" value={props.draconisArtSubject ?? ''} placeholder="Enter an Interest subject." onChange={(event) => props.onDraconisArtSubjectChange?.(event.target.value)} /></label><label htmlFor="stage0-lyran-language">Language/Any subject<input id="stage0-lyran-language" value={props.draconisLanguageSubject ?? ''} placeholder="Enter a language." onChange={(event) => props.onDraconisLanguageSubjectChange?.(event.target.value)} /></label></>}</div></div>}
            {rasalhagueSelected && <div className="stage0-secondary-action rasalhague-choices"><div><h4>{context?.displayName}</h4><p>100 XP · source-backed Rasalhague awards and required choices.</p></div><div className="stage0-choice-grid"><label htmlFor="stage0-rasalhague-interest">Interest/Any subject<input id="stage0-rasalhague-interest" value={props.draconisArtSubject ?? ''} placeholder="Enter an Interest subject." onChange={(event) => props.onDraconisArtSubjectChange?.(event.target.value)} /></label>{rasalhagueExpatriateSelected && <><label htmlFor="stage0-rasalhague-language">Clan War Expatriate language<select id="stage0-rasalhague-language" value={props.draconisLanguageSubject ?? ''} onChange={(event) => props.onDraconisLanguageSubjectChange?.(event.target.value)}><option value="">Choose a language.</option>{getLifeModuleLanguageSelectorOptions('rasalhague-choice-languages').map((language) => <option key={language}>{language}</option>)}</select></label><label htmlFor="stage0-rasalhague-protocol">Protocol destination<select id="stage0-rasalhague-protocol" value={props.draconisTraitChoice ?? ''} onChange={(event) => props.onDraconisTraitChoiceChange?.(event.target.value)}><option value="">Choose a destination.</option><option>Lyran</option><option>Draconis</option></select></label></>}</div></div>}
            {terranSelected && <div className="stage0-secondary-action terran-choices">
              <div><h4>{context?.displayName}</h4><p>Source-defined Terran awards and required choices. Parent choices must be distinct; sub-affiliation choices are independently resolved.</p></div>
              <div className="stage0-choice-grid">
                <label htmlFor="stage0-terran-attribute-one">Attribute choice 1<select id="stage0-terran-attribute-one" value={props.terranAttributeOne ?? ''} onChange={(event) => props.onTerranChoiceChange?.('attributeOne', event.target.value)}><option value="">Choose an Attribute.</option>{['STR','BOD','DEX','RFL','INT','WIL','CHA','EDG'].filter((id) => id !== 'INT' && id !== 'EDG').map((id) => <option key={id}>{id}</option>)}</select></label>
                <label htmlFor="stage0-terran-attribute-two">Attribute choice 2<select id="stage0-terran-attribute-two" value={props.terranAttributeTwo ?? ''} onChange={(event) => props.onTerranChoiceChange?.('attributeTwo', event.target.value)}><option value="">Choose an Attribute.</option>{['STR','BOD','DEX','RFL','INT','WIL','CHA','EDG'].filter((id) => id !== 'INT' && id !== 'EDG').map((id) => <option key={id}>{id}</option>)}</select></label>
                <label htmlFor="stage0-terran-language-one">Language choice 1<select id="stage0-terran-language-one" value={props.terranLanguageOne ?? ''} onChange={(event) => props.onTerranChoiceChange?.('languageOne', event.target.value)}><option value="">Choose a Language.</option>{getLifeModuleLanguageSelectorOptions('any-language').filter((language) => language !== 'English').map((language) => <option key={language}>{language}</option>)}</select></label>
                <label htmlFor="stage0-terran-language-two">Language choice 2<select id="stage0-terran-language-two" value={props.terranLanguageTwo ?? ''} onChange={(event) => props.onTerranChoiceChange?.('languageTwo', event.target.value)}><option value="">Choose a Language.</option>{getLifeModuleLanguageSelectorOptions('any-language').filter((language) => language !== 'English').map((language) => <option key={language}>{language}</option>)}</select></label>
                {['stage0.terran.martian-citizen','stage0.terran.venusian-citizen'].includes(context?.id ?? '') && <label htmlFor="stage0-terran-secondary-language">Dependent secondary Language<select id="stage0-terran-secondary-language" value={props.secondaryLanguage} onChange={(event) => props.onSecondaryLanguageChange(event.target.value)}><option value="">Choose a Language.</option>{getLifeModuleLanguageSelectorOptions('any-language').map((language) => <option key={language}>{language}</option>)}</select></label>}
                {context?.id === 'stage0.terran.belter' && <><label htmlFor="stage0-terran-trait-one">Belter Trait 1<input id="stage0-terran-trait-one" value={props.terranTraitOne ?? ''} onChange={(event) => props.onTerranChoiceChange?.('traitOne', event.target.value)} placeholder="trait.id" /></label><label htmlFor="stage0-terran-trait-two">Belter Trait 2<input id="stage0-terran-trait-two" value={props.terranTraitTwo ?? ''} onChange={(event) => props.onTerranChoiceChange?.('traitTwo', event.target.value)} placeholder="trait.id" /></label></>}
                {context?.id !== 'stage0.terran' && <label htmlFor="stage0-terran-skill-one">{context?.id === 'stage0.terran.terran-citizen' ? 'Skill choice 1' : 'Skill choice'}<input id="stage0-terran-skill-one" value={props.terranSkillOne ?? ''} onChange={(event) => props.onTerranChoiceChange?.('skillOne', event.target.value)} placeholder="skill.id|subject" /></label>}
                {['stage0.terran.belter','stage0.terran.outer-system-citizen','stage0.terran.terran-citizen'].includes(context?.id ?? '') && <label htmlFor="stage0-terran-skill-two">Skill choice 2<input id="stage0-terran-skill-two" value={props.terranSkillTwo ?? ''} onChange={(event) => props.onTerranChoiceChange?.('skillTwo', event.target.value)} placeholder="skill.id|subject" /></label>}
                {context?.id === 'stage0.terran.terran-citizen' && <><label htmlFor="stage0-terran-skill-three">Skill choice 3<input id="stage0-terran-skill-three" value={props.terranSkillThree ?? ''} onChange={(event) => props.onTerranChoiceChange?.('skill3', event.target.value)} placeholder="skill.id|subject" /></label><label htmlFor="stage0-terran-skill-four">Skill choice 4<input id="stage0-terran-skill-four" value={props.terranSkillFour ?? ''} onChange={(event) => props.onTerranChoiceChange?.('skill4', event.target.value)} placeholder="skill.id|subject" /></label></>}
                {(context?.id === 'stage0.terran.martian-citizen' || context?.id === 'stage0.terran.venusian-citizen') && <p className="scope-note">Choose the secondary Language above; this package applies its dependent Language award to that selection.</p>}
                {context?.id === 'stage0.terran.venusian-citizen' && <p className="scope-note">Birth Year remains deferred until chronology is available. Final completion stays blocked until the restriction is resolved.</p>}
              </div>
            </div>}
            {independentSelected && <div className="stage0-secondary-action independent-choices">
              <div><h4>{subSelected ? context?.displayName : 'Independent'}</h4><p>{subSelected ? 'Source-defined Independent sub-affiliation awards and required choices.' : '50 XP parent Independent affiliation package.'}</p></div>
              {independentNearestRequired && <label htmlFor="stage0-independent-nearest-state">Nearest modeled state
                <select id="stage0-independent-nearest-state" value={independentChoices.nearestStateContext ?? ''} onChange={(event) => props.onIndependentChoiceChange?.('nearestStateContext', event.target.value)}><option value="">Choose a state…</option>{getNearestStateOptions().map((entry) => <option key={entry.id} value={entry.id}>{nearestStateLabel(entry.displayName)}</option>)}</select>
                <small>Choose the nearest state manually; this does not grant its affiliation awards.</small>
              </label>}
              {independentLanguageRequired && <label htmlFor="stage0-independent-language">{independentNearestRequired ? 'Nearest-state Language' : 'Tortuga Language'}
                <select id="stage0-independent-language" value={independentChoices.independentSecondaryLanguage ?? ''} disabled={independentNearestRequired && !independentNearest} onChange={(event) => props.onIndependentChoiceChange?.('independentSecondaryLanguage', event.target.value)}><option value="">{independentNearestRequired && !independentNearest ? 'Choose a state first…' : 'Choose a Language…'}</option>{independentLanguages.map((language) => <option key={language}>{language}</option>)}</select>
              </label>}
              {independentSkillChoices.map((award) => <label key={award.id} htmlFor={`stage0-independent-${award.id}`}>Skill choice
                <select id={`stage0-independent-${award.id}`} value={independentChoices[award.id] ?? ''} onChange={(event) => props.onIndependentChoiceChange?.(award.id, event.target.value)}><option value="">Choose a Skill…</option>{independentSkillOptions(award).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
              </label>)}
            </div>}
            {!context && <p className="stage0-inactive-choice">Choose an affiliation to view applicable attributes.</p>}
            </section>
            <section className="stage0-contextual-section stage0-sub-affiliation-attributes is-inactive">
              <h4>Sub-Affiliation Attributes</h4>
              <p className="stage0-inactive-choice">{subSelected ? 'Parent affiliation attributes are shown in the selected context.' : 'No sub-affiliation selected.'}</p>
            </section>
            </div>
            <div className={`order-affiliation-choices stage0-order-attributes${orderSelected ? '' : ' is-disabled'}`}>
              <h4>ComStar/WoB Attributes</h4>
              {orderSelected ? <>
               <div><h4>{effectiveOrderAffiliation === 'comstar' ? 'ComStar' : 'Word of Blake'} affiliation layer</h4><p>50 XP in addition to the full birth-affiliation package. Nearest state is an explicit bounded choice because geographic resolution remains deferred.</p></div>
              <div className="stage0-choice-grid">
                <label htmlFor="stage0-order-nearest-state">Nearest modeled state
                  <select id="stage0-order-nearest-state" {...controlStatusProps(controlStatus({ required: true, resolved: Boolean(nearestState) }), requirementDescriptionId)} value={props.orderNearestStateContext} onChange={(event) => props.onOrderNearestStateChange(event.target.value)}><option value="">Choose a state…</option>{getNearestStateOptions().map((entry) => <option key={entry.id} value={entry.id}>{nearestStateLabel(entry.displayName)}</option>)}</select>
                </label>
                <label htmlFor="stage0-order-language">Nearest-state language
                  <select id="stage0-order-language" {...controlStatusProps(controlStatus({ required: true, resolved: nearestLanguages.includes(props.orderSecondaryLanguage), disabled: !nearestState }), requirementDescriptionId)} value={props.orderSecondaryLanguage} disabled={!nearestState} onChange={(event) => props.onOrderSecondaryLanguageChange(event.target.value)}><option value="">{nearestState ? 'Choose a language…' : 'Choose a state first…'}</option>{nearestLanguages.map((language) => <option key={language}>{language}</option>)}</select>
                </label>
                <label htmlFor="stage0-order-technician">Technician subskill
                  <select id="stage0-order-technician" {...controlStatusProps(controlStatus({ required: true, resolved: TECHNICIAN_SUBSKILLS.includes(props.orderTechnicianSubskill as (typeof TECHNICIAN_SUBSKILLS)[number]) }), requirementDescriptionId)} value={props.orderTechnicianSubskill} onChange={(event) => props.onOrderTechnicianSubskillChange(event.target.value)}><option value="">Choose a Technician subskill…</option>{TECHNICIAN_SUBSKILLS.map((skill) => <option key={skill}>{skill}</option>)}</select>
                </label>
              </div>
               <small>Characters with this affiliation may not possess Extra Income or Property.</small>
              </> : null}
            </div>
            {props.clanSelectors}
            <p id={requirementDescriptionId} className="sr-only">Complete each marked required control before continuing. Disabled controls become available after their prerequisite selection.</p>
            <div className={`stage0-requirements${terranAffiliationReady && !props.clanContinuationBlocked ? ' ready' : ''}`} role="status">{props.previewFailed ? <p role="alert">The selected Stage 0 choices could not be previewed. Adjust the selections before continuing.</p> : props.clanContinuationBlocked ? <p>Clan Continue remains unavailable until CL0-E4 supplies the required commitment workflow.</p> : <p>{terranAffiliationReady ? 'Previewing selected Stage 0 choices. Continue to apply them and advance to Stage 1.' : 'Complete each marked required control before continuing.'}</p>}<button className="button" type="button" disabled={continueDisabled} onClick={props.onApplyAffiliation}>Continue</button></div>
          </div>
        : <p className="stage0-package-pending">Complete the legacy compatibility step above to unlock the affiliation package.</p>}
    </section>
  </div>
}

function nearestStateLabel(displayName: string): string {
  return displayName.replace(' / ', ' - ')
}
