import idioms from './idioms.json'
import onInAt from './on_in_at.json'
import presentTenses from './present_tenses.json'
import itWords from './it_words.json'
import cookingAndServing from './cooking_and_serving.json'
import normalVsAdvanced from './normal_vs_advanced.json'
import hand from './hand.json'
import usefulPhrases from './useful_phrases.json'
import road from './road.json'
import memorizeRememberRecall from './memorize_remember_recall.json'
import wordsWeeks1To8 from './words_weeks_1_8.json'
import grammarWeeks1To8 from './grammar_weeks_1_8.json'
import prepositionsPhrasalVerbsWeeks1To8 from './prepositions_phrasal_verbs_weeks_1_8.json'
import wordsWeeks9To12 from './words_weeks_9_12.json'
import grammarWeeks9To12 from './grammar_weeks_9_12.json'
import prepositionsPhrasalVerbsWeeks9To12 from './prepositions_phrasal_verbs_weeks_9_12.json'
import wordsWeeks13To16 from './words_weeks_13_16.json'
import grammarWeeks13To16 from './grammar_weeks_13_16.json'
import prepositionsPhrasalVerbsWeeks13To16 from './prepositions_phrasal_verbs_weeks_13_16.json'
import wordsWeeks17To20 from './words_weeks_17_20.json'
import grammarWeeks17To20 from './grammar_weeks_17_20.json'
import prepositionsPhrasalVerbsWeeks17To20 from './prepositions_phrasal_verbs_weeks_17_20.json'

// Each week lives in ./weeks/week_N.json; drop in a new file to add a week
const modules = import.meta.glob('./weeks/week_*.json', { eager: true, import: 'default' })

const weekNumber = (path) => Number(path.match(/week_(\d+)\.json$/)[1])

const weeks = Object.fromEntries(
    Object.keys(modules)
        .sort((a, b) => weekNumber(a) - weekNumber(b))
        .map(path => [`week_${weekNumber(path)}`, modules[path]])
)

export const en = { ...weeks, idioms, 'words weeks 1-8': wordsWeeks1To8, 'grammar weeks 1-8': grammarWeeks1To8, 'prepositions & phrasal verbs weeks 1-8': prepositionsPhrasalVerbsWeeks1To8, 'words weeks 9-12': wordsWeeks9To12, 'grammar weeks 9-12': grammarWeeks9To12, 'prepositions & phrasal verbs weeks 9-12': prepositionsPhrasalVerbsWeeks9To12, 'words weeks 13-16': wordsWeeks13To16, 'grammar weeks 13-16': grammarWeeks13To16, 'prepositions & phrasal verbs weeks 13-16': prepositionsPhrasalVerbsWeeks13To16, 'words weeks 17-20': wordsWeeks17To20, 'grammar weeks 17-20': grammarWeeks17To20, 'prepositions & phrasal verbs weeks 17-20': prepositionsPhrasalVerbsWeeks17To20, 'on in at': onInAt, 'present tenses': presentTenses, 'it words': itWords, 'cooking and serving': cookingAndServing, 'normal vs advanced': normalVsAdvanced, hand, 'useful phrases': usefulPhrases, road, 'memorize remember recall': memorizeRememberRecall }
