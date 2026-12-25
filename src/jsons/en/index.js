import idioms from './idioms.json'
import onInAt from './on_in_at.json'
import presentTenses from './present_tenses.json'
import itWords from './it_words.json'
import prepositionsWeeks1To8 from './prepositions_weeks_1_8.json'
import phrasalVerbsWeeks1To8 from './phrasal_verbs_weeks_1_8.json'

// Each week lives in ./weeks/week_N.json; drop in a new file to add a week
const modules = import.meta.glob('./weeks/week_*.json', { eager: true, import: 'default' })

const weekNumber = (path) => Number(path.match(/week_(\d+)\.json$/)[1])

const weeks = Object.fromEntries(
    Object.keys(modules)
        .sort((a, b) => weekNumber(a) - weekNumber(b))
        .map(path => [`week_${weekNumber(path)}`, modules[path]])
)

// One group (e.g. `words`) from every week in a range, joined into a single list;
// built from the week files, so edits and `isActive: false` there apply here too
const groupFromWeeks = (title, from, to) => Object.entries(weeks)
    .filter(([key]) => {
        const n = Number(key.replace('week_', ''))
        return n >= from && n <= to
    })
    .map(([key, groups]) => ({ key, group: groups.find(group => group.title === title) }))
    .filter(({ group }) => group)

const wordsWeeks1To8 = groupFromWeeks('words', 1, 8).flatMap(({ group }) => group.items)

// Grammar keeps each week's explanation, one after another, above the joined sentences
const grammarWeeks1To8 = {
    description: groupFromWeeks('grammar', 1, 8).map(({ group }) => group.description).filter(Boolean).join('<hr>'),
    items: groupFromWeeks('grammar', 1, 8).flatMap(({ group }) => group.items),
}

export const en = { ...weeks, idioms, 'words weeks 1-8': wordsWeeks1To8, 'grammar weeks 1-8': grammarWeeks1To8, 'prepositions weeks 1-8': prepositionsWeeks1To8, 'phrasal verbs weeks 1-8': phrasalVerbsWeeks1To8, 'on in at': onInAt, 'present tenses': presentTenses, 'it words': itWords }
