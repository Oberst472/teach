<template>
  <section class='app' :class='`app--tab-${data.mobileTab}`'>
    <!-- Only shown on narrow screens, where one panel is visible at a time -->
    <nav class='app__tabs'>
      <button class='app__tab'
              v-for='tab in tabs'
              :key='tab.key'
              :class='{"app__tab--active": data.mobileTab === tab.key}'
              @click='selectTab(tab.key)'
      >{{ tab.title }}</button>
    </nav>

    <ul class='app__nav first'>
      <li class='app__nav-item app__nav-title'>
        Categories
      </li>
      <template v-for='entry in sidebarEntries' :key='entry.key'>
        <li class='app__nav-item app__nav-group app__nav-item--category'
            v-if='entry.isFolder'
            :class='{"app__nav-group--open": data.openGroups.includes(entry.key)}'
            @click='toggleGroup(entry.key)'
        >
          <span><span class='app__nav-group-arrow'>▸</span>{{ `${entry.key} (${entry.count})` }}</span>
        </li>
        <template v-else-if='isGroup(entry.item)'>
          <li class='app__nav-item app__nav-group app__nav-item--category'
              :style='indent(entry.depth)'
              :class='{"app__nav-group--open": data.openGroups.includes(entry.key)}'
              @click='toggleGroup(entry.key)'
          >
            <span><span class='app__nav-group-arrow'>▸</span>{{ entry.key }}</span>
            <span class='app__nav-done'
                  v-if='groupDone(entry.key, entry.item)'
                  :class='`app__nav-done--${doneAge(groupDone(entry.key, entry.item).latest)}`'
                  :title='groupDone(entry.key, entry.item).title'
            >{{ groupDone(entry.key, entry.item).label }}</span>
          </li>
          <template v-if='data.openGroups.includes(entry.key)'>
            <li class='app__nav-item app__nav-item--nested app__nav-item--category'
                :class='{"app__nav-item--active": data.activeCategoryWord === `${entry.key} / ${group.title}`}'
                v-for='group in entry.item'
                :style='indent(entry.depth + 1)'
                @click='changeActiveCategory(`${entry.key} / ${group.title}`)'
            >
              <span>{{ withCount(group.title, activeOnly(group.items)) }}</span>
              <span class='app__nav-done'
                    v-if='data.completed[`${entry.key} / ${group.title}`]'
                    :class='`app__nav-done--${doneAge(`${entry.key} / ${group.title}`)}`'
                    :title='doneTitle(`${entry.key} / ${group.title}`)'
              >{{ doneLabel(`${entry.key} / ${group.title}`) }}</span>
            </li>
          </template>
        </template>
        <li class='app__nav-item app__nav-item--category'
            v-else
            :style='indent(entry.depth)'
            :class='{"app__nav-item--active": data.activeCategoryWord === entry.key}'
            @click='changeActiveCategory(entry.key)'
        >
          <span>{{ withCount(entry.key, wordsOf(entry.item)) }}</span>
          <span class='app__nav-done'
                v-if='data.completed[entry.key]'
                :class='`app__nav-done--${doneAge(entry.key)}`'
                :title='doneTitle(entry.key)'
          >{{ doneLabel(entry.key) }}</span>
        </li>
      </template>
    </ul>

    <ul class='app__nav second'>
      <li class='app__nav-item app__nav-title'>
        <span class="app__nav-title-text">{{ hasCards ? 'Words' : 'Rules' }}</span>
        <button v-if="hasCards"
                class="app__nav-item-btn app__nav-item-btn--green"
                title="Swap the question and answer languages"
                @click="data.isAlgorithmChanged = !data.isAlgorithmChanged">{{ data.isAlgorithmChanged ? 'EN → RU' : 'RU → EN' }}
        </button>
        <button v-if="hasCards" class="app__nav-item-btn app__nav-item-btn--typing" @click="data.isKeyboardActive = true">Typing practice</button>
        <button class="app__nav-item-btn app__nav-item-btn--done"
                :title="data.completed[data.activeCategoryWord] ? `${doneTitle(data.activeCategoryWord)}. Нажмите, чтобы записать сегодняшнюю дату` : 'Отметить категорию пройденной сегодня'"
                @click="markCategoryDone">{{ doneButtonText }}
        </button>
      </li>

      <li class='app__nav-item app__nav-description'
          v-if='descriptions[data.activeCategoryWord]'
          v-html='descriptions[data.activeCategoryWord]'
      ></li>

      <li class='app__nav-item' v-for='item in data.currentCategoryWords' :key='item.id'>
        <span class="app__nav-num" v-if="item.number">{{ item.number }}.</span>
        <span class="app__nav-word" v-html="item.original"></span>
        <span class="app__nav-word-sep">—</span>
        <span class="app__nav-word-translate" v-html="item.translate"></span>
      </li>
    </ul>

    <div class='app__content' v-if='!hasCards'>
      <div class='app__content-empty'>This topic has only rules, there are no cards to practise.</div>
    </div>
    <div class='app__content' v-else>
      <div class='app__content-stats'>
        <span class='app__content-stat app__content-stat--number' v-if='data.current?.number' title='Card number in the word list'>№ {{ data.current.number }}</span>
        <span class='app__content-stat app__content-stat--correct' title='Correct answers'>✓ {{ data.score.correct }}</span>
        <span class='app__content-stat app__content-stat--wrong' title='Wrong answers'>✗ {{ data.score.wrong }}</span>
        <span class='app__content-stat' :class="{'app__content-stat--accent': cardsLeft === 1}"
              title='Cards not marked correct yet'>
          {{ cardsLeft === 1 ? 'last card' : `${cardsLeft} left` }}
        </span>
      </div>

      <div class='app__content-finish' v-if='isFinished'>
        <div class='app__content-finish-title'>All {{ data.defaultEls.length }} cards correct! 🎉</div>
        <div>✓ {{ data.score.correct }} · ✗ {{ data.score.wrong }}</div>
        <div class='app__content-finish-btns'>
          <button class='app__content-btn correct' @click='markCategoryDone'>{{ doneButtonText }}</button>
          <button class='app__content-btn' @click='restartLearning'>Start again</button>
        </div>
      </div>

      <template v-else>
      <div class='app__content-label'>{{ data.isAlgorithmChanged ? 'English' : 'Russian' }}</div>
      <div class='app__content-current' v-html='question'></div>

      <div class='app__content-translate'
           :class='{"hide": data.hidePrompt, [`app__content-translate--${data.result}`]: data.result}'
           v-html='answer'
      ></div>

      <div class='app__content-voice' v-if='isVoiceAvailable && (data.voice.isListening || data.voice.heard.length || data.voice.error)' aria-live='polite'>
        <template v-if='data.voice.isListening'>
          <span class='app__content-voice-label'>Listening…</span> {{ data.voice.interim }}
        </template>
        <template v-else-if='data.voice.heard.length'>
          <div>
            <span class='app__content-voice-label'>Heard:</span>
            <template v-for='(word, index) in data.voice.heard' :key='index'>{{ ' ' }}<span :class='{"app__content-voice-wrong": !word.isRight}'>{{ word.text }}</span></template>
          </div>
          <button v-if='!data.result' class='app__content-voice-btn' @click='acceptVoice'>I said it right</button>
        </template>
        <template v-else>{{ data.voice.error }}</template>
      </div>

      <div class='app__content-inp'>
        <!-- A one-line textarea: browsers don't offer autofill suggestions for it, unlike <input> -->
        <textarea ref='answerInput'
                  rows='1'
                  v-model='data.inpValue'
                  :class='{[`is-${data.result}`]: data.result}'
                  :placeholder='`type the ${data.isAlgorithmChanged ? "Russian" : "English"} and press Enter`'
                  autocomplete='off'
                  autocorrect='off'
                  autocapitalize='off'
                  spellcheck='false'
                  @keydown.enter.prevent='onEnter'
                  @keydown='onInputHotkey'
        ></textarea>
        <div class='app__content-feedback' v-if='data.result'>
          {{ feedbackText }}
        </div>
      </div>

      <div class='app__content-btns'>
        <button v-if='isVoiceAvailable' class='app__content-btn voice' :class='{"voice--on": data.voice.isListening}'
                @click='toggleVoice' :disabled='!data.hidePrompt'>{{ voiceButtonText }} <span class='app__content-key'>2</span></button>
        <button class='app__content-btn show' @click='showAnswer' :disabled='!data.hidePrompt'>Show answer <span class='app__content-key'>1</span></button>
      </div>

      <div class='app__content-btns'>
        <!-- Grading opens only once the answer is visible -->
        <button class='app__content-btn correct' @click='markCorrect' :disabled='data.hidePrompt'>✓ Correct <span class='app__content-key'>3</span></button>
        <button class='app__content-btn wrong' @click='markWrong' :disabled='data.hidePrompt'>✗ Incorrect <span class='app__content-key'>4</span></button>
      </div>
      </template>

      <p class='app__content-help'>
        <b>1</b> / empty <b>Enter</b> — show answer, then <b>3</b> — correct (card leaves the deck)
        or <b>4</b> — incorrect (card stays). In the input digits work only while it's empty.<br>
        <template v-if='isVoiceAvailable'><b>2</b> — answer by voice, <b>2</b> again — stop.<br></template>
        Typed answer + <b>Enter</b> — check it: a right one moves on by itself, after a wrong one <b>Enter</b> — next card.
      </p>
    </div>
    <SectionKeyboard
        v-if="data.isKeyboardActive"
        :items="data.currentCategoryWords"
        @onClose="data.isKeyboardActive = false"
    />
  </section>
</template>

<script lang='ts'>
export default {
  name: ''
}
</script>

<script setup lang='ts'>
import {en} from './jsons/en'
import {computed, nextTick, onMounted, reactive, ref, watch} from 'vue';
import SectionKeyboard from './components/sections/keyboard/index.vue'
import {isVoiceSupported, listen} from './voice/recognition'
import {compareSpoken, isSpokenCorrectly, spokenVariants} from './voice/match'

const data = reactive({
  inpValue: '',
  activeCategoryWord: '',
  hidePrompt: true,
  current: '' as string,
  els: [],
  defaultEls: [],
  currentCategoryWords: [],
  words: [],
  isKeyboardActive: false,
  isAlgorithmChanged: false,
  openGroups: [] as string[],
  mobileTab: 'practice' as 'categories' | 'words' | 'practice',
  result: '' as '' | 'correct' | 'wrong' | 'shown',
  score: {correct: 0, wrong: 0},
  // Answering by voice: `heard` is the last phrase that didn't match, word by word
  voice: {isListening: false, interim: '', heard: [] as { text: string, isRight: boolean }[], error: ''},
  // Cards marked correct leave the deck until the category is restarted
  learned: [] as string[],
  // When each category was last marked as done: { [category key]: ISO date }
  completed: {} as Record<string, string>,
})

const answerInput = ref(null)

const cardKey = (card) => `${card.original}|${card.translate}`
const isLearned = (card) => data.learned.includes(cardKey(card))
const cardsLeft = computed(() => data.defaultEls.length - data.learned.length)
// A topic can have only a description (grammar), with nothing to practise
const hasCards = computed(() => data.defaultEls.length > 0)
const isFinished = computed(() => data.defaultEls.length > 0 && cardsLeft.value <= 0)
let nextTimer = null

const stripHtml = (text = '') => text.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()

const question = computed(() => data.isAlgorithmChanged ? data.current.original : data.current.translate)
const answer = computed(() => data.isAlgorithmChanged ? data.current.translate : data.current.original)

// Loose comparison: case, apostrophe style, punctuation and extra spaces don't matter
const normalize = (text: string) => stripHtml(text).toLowerCase()
  .replace(/[’‘`]/g, "'")
  .replace(/[.,!?;:"«»—–-]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

// Accepted answers: the whole card, or just its first line (what follows <br> is an example
// or a note), with or without the parts in brackets, and each alternative of
// "thin / skinny" or "mother, mum"
const acceptedAnswers = computed(() => {
  const full = stripHtml(answer.value?.split(/<br\s*\/?>/i)[0])
  const versions = [full, full.replace(/\([^)]*\)/g, ' '), full.replace(/[()]/g, '')]
  const parts = versions.flatMap(version => [version, ...version.split(/\s\/\s|,/)])
  return new Set([answer.value, ...parts].map(normalize).filter(Boolean))
})

const feedbackText = computed(() => ({
  correct: 'Correct! Next card…',
  wrong: 'Not quite — compare with the answer above. Enter — next card.',
  shown: 'Did you know it? Correct (3) or Incorrect (4).',
}[data.result]))

const tabs = [
  {key: 'categories', title: 'Categories'},
  {key: 'words', title: 'Words'},
  {key: 'practice', title: 'Practice'},
]

const selectTab = function (key) {
  data.mobileTab = key
  if (key === 'practice') focusInput()
}

const focusInput = () => nextTick(() => answerInput.value?.focus())

const showAnswer = function () {
  resetVoice()
  data.hidePrompt = false
  if (!data.result) data.result = 'shown'
  focusInput()
}

// A right answer, typed or spoken: the card leaves the deck and the next one comes by itself
const acceptAnswer = function (delay = 900) {
  data.hidePrompt = false
  data.result = 'correct'
  data.score.correct++
  if (!isLearned(data.current)) data.learned.push(cardKey(data.current))
  nextTimer = setTimeout(showNextWord, delay)
}

// The answer is spoken in English, so only in the RU → EN direction
const isVoiceAvailable = computed(() => isVoiceSupported && !data.isAlgorithmChanged)
const voiceButtonText = computed(() => {
  if (data.voice.isListening) return '■ Stop'
  return data.voice.heard.length || data.voice.error ? '🎤 Try again' : '🎤 Speak'
})
let voiceSession = null

const resetVoice = function () {
  voiceSession?.cancel()
  voiceSession = null
  data.voice = {isListening: false, interim: '', heard: [], error: ''}
}

// A mismatch isn't graded: the recognizer may be wrong too, so the card stays open for another try
const checkVoice = function (alternatives: string[]) {
  const variants = spokenVariants(answer.value)
  const right = alternatives.find(text => isSpokenCorrectly(text, variants))
  resetVoice()
  if (right) {
    data.voice.heard = right.split(' ').map(text => ({text, isRight: true}))
    acceptAnswer(1500)
  } else {
    data.voice.heard = compareSpoken(alternatives, variants)
  }
}

// Starts listening, or stops early and checks what was heard so far
const toggleVoice = function () {
  if (!isVoiceAvailable.value || !data.hidePrompt || isFinished.value) return
  focusInput()
  if (data.voice.isListening) return voiceSession?.stop()
  resetVoice()
  data.voice.isListening = true
  voiceSession = listen({
    // Dialogues have pauses between the lines
    isLong: /[.?!]\s+\S/.test(stripHtml(answer.value.split(/<br\s*\/?>/i)[0])),
    onInterim: text => data.voice.interim = text,
    onResult: checkVoice,
    onError: message => {
      resetVoice()
      data.voice.error = message
    },
  })
}

const acceptVoice = function () {
  data.voice.heard = data.voice.heard.map(word => ({...word, isRight: true}))
  acceptAnswer()
}

const checkAnswer = function () {
  resetVoice()
  if (acceptedAnswers.value.has(normalize(data.inpValue))) {
    acceptAnswer()
  } else {
    data.hidePrompt = false
    data.result = 'wrong'
    data.score.wrong++
  }
}

// Self-check buttons: "correct" removes the card from the deck, "incorrect" keeps it
const markCorrect = function () {
  if (isFinished.value || data.hidePrompt) return
  if (data.result !== 'correct') data.score.correct++
  if (!isLearned(data.current)) data.learned.push(cardKey(data.current))
  showNextWord()
}

const markWrong = function () {
  if (isFinished.value || data.hidePrompt) return
  if (data.result !== 'wrong') data.score.wrong++
  showNextWord()
}

const COMPLETED_KEY = 'completedCategories'

const loadCompleted = function () {
  try {
    return JSON.parse(localStorage.getItem(COMPLETED_KEY)) || {}
  } catch {
    return {}
  }
}

// Keys stored before a category was changed: "it words / words" → "it words" (it used to have groups),
// "words weeks 9-12" → "words weeks 1-12" and "road" → "hand, road, memorize" (categories merged)
const currentKey = function (key: string) {
  if (categories.value[key]) return key
  const parent = key.split(' / ')[0]
  if (categories.value[parent]) return parent
  if (['hand', 'road', 'memorize remember recall'].includes(key)) return 'hand, road, memorize'
  return key.replace(/ weeks (1-8|9-12)$/, ' weeks 1-12')
}

// Stored dates under the current keys; for merged categories the older date stays
const migrateCompleted = function (stored: Record<string, string>) {
  const result = {}
  Object.entries(stored).forEach(([key, date]) => {
    const newKey = currentKey(key)
    if (!result[newKey] || date < result[newKey]) result[newKey] = date
  })
  return result
}

// Marking again overwrites the date with today's
const markCategoryDone = function () {
  data.completed = {...data.completed, [data.activeCategoryWord]: new Date().toISOString()}
  localStorage.setItem(COMPLETED_KEY, JSON.stringify(data.completed))
}

// Whole calendar days between the date and today
const daysSinceDone = function (key: string) {
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  return Math.round((startOfDay(new Date()) - startOfDay(new Date(data.completed[key]))) / 86400000)
}

const pluralDays = function (n: number) {
  if (n % 10 === 1 && n % 100 !== 11) return 'день'
  if ([2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)) return 'дня'
  return 'дней'
}

const doneLabel = function (key: string) {
  const days = daysSinceDone(key)
  if (days <= 0) return 'сегодня'
  if (days === 1) return 'вчера'
  return `${days} ${pluralDays(days)} назад`
}

// Badge colour: fresh (up to 3 days), week (up to 7), old (time to repeat)
const doneAge = function (key: string) {
  const days = daysSinceDone(key)
  if (days <= 3) return 'fresh'
  if (days <= 7) return 'week'
  return 'old'
}

const doneTitle = (key: string) => `Пройдено ${new Date(data.completed[key]).toLocaleDateString('ru-RU')}`

// Week summary: the most recent date among its groups, plus "2/4" while not every group is done
const groupDone = function (key: string, groups) {
  const keys = groups.map(group => `${key} / ${group.title}`)
  const done = keys.filter(groupKey => data.completed[groupKey])
  if (!done.length) return null
  const latest = done.reduce((a, b) => data.completed[a] > data.completed[b] ? a : b)
  return {
    latest,
    label: done.length < keys.length ? `${done.length}/${keys.length} · ${doneLabel(latest)}` : doneLabel(latest),
    title: groups.map((group, index) => `${group.title}: ${data.completed[keys[index]] ? doneLabel(keys[index]) : 'не пройдено'}`).join('\n'),
  }
}

const doneButtonText = computed(() => data.completed[data.activeCategoryWord] && daysSinceDone(data.activeCategoryWord) <= 0
  ? '✓ Пройдено сегодня'
  : '✓ Я прошёл')

const restartLearning = function () {
  data.learned = []
  data.score = {correct: 0, wrong: 0}
  data.els = JSON.parse(JSON.stringify(data.defaultEls))
  showNextWord()
}

// Enter: empty input shows the answer, typed input is checked; after a checked answer goes next,
// but a merely shown answer waits for Correct / Incorrect
const onEnter = function () {
  if (data.result === 'shown') return
  if (data.result) return showNextWord()
  if (!data.inpValue.trim()) return showAnswer()
  checkAnswer()
}

// A category is an array of words, an array of groups: { title, description?, items: [words] },
// or a single list with a description: { description, items: [words] }
const isGroup = (item) => Boolean(item[0]?.items)
// Soft delete: words with `isActive: false` stay in the data but are never shown
const activeOnly = (words) => words.filter(word => word.isActive !== false)
const withCount = (title: string, words) => words.length ? `${title} (${words.length} сл.)` : title
const wordsOf = (item) => activeOnly(Array.isArray(item) ? item : item.items)

// Flat map of selectable categories; grouped ones are keyed as `week / group title`
const categories = computed(() => {
  const result = {}
  Object.entries(data.words).forEach(([key, item]) => {
    if (isGroup(item)) item.forEach(group => result[`${key} / ${group.title}`] = activeOnly(group.items))
    else result[key] = wordsOf(item)
  })
  return result
})

// Optional group descriptions (e.g. a grammar explanation), keyed the same way as `categories`
const descriptions = computed(() => {
  const result = {}
  Object.entries(data.words).forEach(([key, item]) => {
    if (isGroup(item)) item.forEach(group => {
      if (group.description) result[`${key} / ${group.title}`] = group.description
    })
    else if (item.description) result[key] = item.description
  })
  return result
})

// Collapsible root folders in the sidebar, in this order, before the other categories;
// the category keys stay the same, so saved progress isn't affected
const FOLDERS = [
  {name: '365.1-12', has: (key: string) => / weeks 1-12$/.test(key)},
  {name: '365.13-16', has: (key: string) => / weeks 13-16$/.test(key)},
  {name: '365.17-20', has: (key: string) => / weeks 17-20$/.test(key)},
  {name: 'weeks', has: (key: string) => /^week_\d+$/.test(key)},
]
const folderOf = (key: string) => FOLDERS.find(folder => folder.has(key))

const sidebarEntries = computed(() => {
  const entries = Object.entries(data.words)
  return [
    ...FOLDERS.flatMap(folder => {
      const inside = entries.filter(([key]) => folder.has(key))
      if (!inside.length) return []
      return [
        {key: folder.name, isFolder: true, count: inside.length},
        ...(data.openGroups.includes(folder.name) ? inside.map(([key, item]) => ({key, item, depth: 1})) : []),
      ]
    }),
    ...entries.filter(([key]) => !folderOf(key)).map(([key, item]) => ({key, item, depth: 0})),
  ]
})

// Nested sidebar rows: 15px base padding plus 20px per level
const indent = (depth: number) => depth ? {paddingLeft: `${15 + depth * 20}px`} : null

const toggleGroup = function (key: string) {
  data.openGroups = data.openGroups.includes(key)
    ? data.openGroups.filter(item => item !== key)
    : [...data.openGroups, key]
}

// Expand the group that contains the given category, e.g. `week_1` for `week_1 / words`
const openParentGroup = function (category: string) {
  const parent = category.split(' / ')[0]
  if (parent !== category && !data.openGroups.includes(parent)) data.openGroups.push(parent)
  const folder = folderOf(parent)
  if (folder && !data.openGroups.includes(folder.name)) data.openGroups.push(folder.name)
}

const changeActiveCategory = function (val: string) {
  data.activeCategoryWord = val
  data.learned = []
  // On narrow screens picking a category goes straight to practice, or to the rules when there are no cards
  data.mobileTab = categories.value[val].length ? 'practice' : 'words'
  data.score = {correct: 0, wrong: 0}
  data.currentCategoryWords = categories.value[val]
  data.defaultEls = JSON.parse(JSON.stringify(data.currentCategoryWords))
  data.els = JSON.parse(JSON.stringify(data.currentCategoryWords))
  showNextWord()
  localStorage.setItem('activeCategoryWord', val)
}
const goNextWord = function (e) {
  // The typing overlay has its own input; don't reveal or skip cards behind it
  if (data.isKeyboardActive) return
  // While typing an answer, keys belong to the input (Enter is handled by it)
  if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
  if (isFinished.value || !hasCards.value) return
  if (['Space', 'Enter', 'Digit1', 'Numpad1'].includes(e.code)) showAnswer()
  if (['Digit2', 'Numpad2'].includes(e.code)) toggleVoice()
  if (['Digit3', 'Numpad3'].includes(e.code)) markCorrect()
  if (['Digit4', 'Numpad4'].includes(e.code)) markWrong()
}

// 1 / 2 / 3 / 4 in the input: hotkeys while it's empty or the card is already answered,
// otherwise they're typed as usual (answers like "in 2005")
const onInputHotkey = function (e) {
  const actions = {1: showAnswer, ...(isVoiceAvailable.value && {2: toggleVoice}), 3: markCorrect, 4: markWrong}
  if (!actions[e.key] || e.ctrlKey || e.metaKey || e.altKey) return
  if (data.inpValue && !data.result) return
  e.preventDefault()
  actions[e.key]()
}
// Draws a random card from the round; a new round takes every card not marked correct yet
const changeInfo = function () {
  const previous = data.current
  data.els = data.els.filter(card => !isLearned(card))
  if (!data.els.length) data.els = JSON.parse(JSON.stringify(data.defaultEls)).filter(card => !isLearned(card))
  if (!data.els.length) return data.current = ''
  let randomIndex = Math.floor(Math.random() * data.els.length)
  // Don't show the same card twice in a row when there is a choice
  if (data.els.length > 1 && previous && cardKey(data.els[randomIndex]) === cardKey(previous)) {
    randomIndex = (randomIndex + 1) % data.els.length
  }
  data.current = data.els.splice(randomIndex, 1)[0]
}
const showNextWord = function () {
  clearTimeout(nextTimer)
  resetVoice()
  data.inpValue = ''
  data.result = ''
  changeInfo()
  data.hidePrompt = true
  focusInput()
}

watch(() => [
  data.isKeyboardActive,
  data.isAlgorithmChanged,
  data.words,
  data.currentCategoryWords,
], () => {
  resetVoice()
  data.inpValue = ''
  data.result = ''
  data.hidePrompt = true
})

onMounted(() => {
  data.words = en
  data.completed = migrateCompleted(loadCompleted())

  let word = currentKey(localStorage.getItem('activeCategoryWord') || '')
  if (!word || !categories.value[word]) {
    word = Object.keys(categories.value)[0]
    localStorage.setItem('activeCategoryWord', word)
  }
  data.activeCategoryWord = word
  openParentGroup(word)
  data.currentCategoryWords = categories.value[word]
  data.defaultEls = JSON.parse(JSON.stringify(data.currentCategoryWords))
  data.els = JSON.parse(JSON.stringify(data.currentCategoryWords))
  showNextWord()

  window.addEventListener('keyup', goNextWord)
  console.info(`${new Date()} v2`);
})
</script>

<style lang='scss'>
.app {
  font-weight: 300;
  width: 100vw;
  height: 100vh;
  box-sizing: border-box;
  display: flex;
  padding: 30px;

  &__nav {
    padding: 0;
    list-style: none;
    margin: 0;
    background-color: rgba(255, 255, 255, 0.05);
    max-height: calc(100vh - 60px);
    overflow: auto;
    display: flex;
    flex-direction: column;
    border-radius: 10px;

    & + & {
      margin-left: 15px;
    }

    &.first {
      width: 320px;
      flex-shrink: 0;
    }

    &.second {
      flex: 1 1 auto;
      min-width: 0;
    }

    &-item {
      padding: 15px;
      font-size: 14px;
      align-items: center;
      flex-shrink: 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      font-weight: 300;
      cursor: pointer;

      &-btn {
        padding: 5px 10px;
        font-size: 12px;
        margin-left: 10px;
        background-color: #4efff0;
        color: #ffffff;

        &--green {
          background-color: #ff50c0;
        }
      }

      &--active {
        background-color: rgba(255, 255, 255, 0.18);
      }

      &--nested {
        padding-left: 35px;
      }

      &--category {
        display: flex;
        justify-content: space-between;
        gap: 10px;
      }

      &-btn--done {
        background-color: #8fd19e;
      }
    }

    &-done {
      flex-shrink: 0;
      padding: 1px 8px;
      font-size: 11px;
      line-height: 18px;
      white-space: nowrap;
      border-radius: 10px;

      &--fresh {
        color: #8fd19e;
        background-color: rgba(143, 209, 158, 0.15);
      }

      &--week {
        color: rgba(255, 255, 255, 0.7);
        background-color: rgba(255, 255, 255, 0.1);
      }

      &--old {
        color: #ffc27a;
        background-color: rgba(255, 194, 122, 0.15);
      }
    }

    &-group {
      font-weight: 500;
      user-select: none;

      &-arrow {
        display: inline-block;
        margin-right: 8px;
        transition: transform 0.15s;
      }

      &--open &-arrow {
        transform: rotate(90deg);
      }
    }

    &-description {
      cursor: default;
      line-height: 1.5;
      background-color: rgba(78, 255, 240, 0.06);

      h3 {
        margin: 0 0 10px;
        font-size: 17px;
        font-weight: 600;
      }

      p {
        margin: 10px 0 4px;
      }

      ul {
        margin: 0;
        padding-left: 20px;
      }

      li {
        margin-bottom: 2px;
      }
    }

    &-num {
      display: inline-block;
      min-width: 28px;
      margin-right: 4px;
      font-size: 13px;
      color: rgba(255, 255, 255, 0.35);
      font-variant-numeric: tabular-nums;
    }

    &-word {
      font-size: 15px;
      font-weight: 600;
      color: #ffffff;

      &-sep {
        margin: 0 6px;
        opacity: 0.3;
      }

      &-translate {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.55);
      }
    }

    &-title {
      font-size: 18px;
      font-weight: 500;
      top: 0;
      position: sticky;
      height: 40px;
      display: flex;
      padding: 0 15px;
      background-color: #2f2f2f;
      border-bottom: 1px solid white;

      &-text {
        margin-right: auto;
      }
    }
  }

  &__content {
    margin-left: 15px;
    padding: 15px 20px 20px;
    width: 420px;
    flex-shrink: 0;
    box-sizing: border-box;
    background-color: rgba(255, 255, 255, 0.05);
    max-height: calc(100vh - 60px);
    overflow: auto;
    display: flex;
    flex-direction: column;
    border-radius: 10px;

    &-stats {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-bottom: 25px;
      font-size: 13px;
    }

    &-stat {
      opacity: 0.6;

      &--correct {
        color: #8fd19e;
        opacity: 0.9;
      }

      &--wrong {
        color: #ff8a8a;
        opacity: 0.9;
      }

      &--number {
        margin-right: auto;
      }

      &--accent {
        color: #ffd24e;
        opacity: 1;
      }
    }

    &-empty {
      margin: auto;
      text-align: center;
      opacity: 0.6;
    }

    &-label {
      margin-bottom: 8px;
      font-size: 12px;
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      opacity: 0.45;
    }

    &-current {
      font-size: 26px;
      text-align: center;
      line-height: 1.25;
      margin-bottom: 25px;
      word-break: break-word;
    }

    &-translate {
      border: 1px dashed rgba(255, 255, 255, 0.3);
      padding: 12px 15px;
      border-radius: 12px;
      font-size: 20px;
      text-align: center;
      color: #8fd19e;
      background-color: rgba(255, 255, 255, 0.07);
      word-break: break-word;
      transition: opacity 0.2s;

      &.hide {
        opacity: 0;
      }

      &--correct {
        border: 1px solid #8fd19e;
      }

      &--wrong {
        border: 1px solid #ff5050;
      }
    }

    &-voice {
      margin-top: 15px;
      font-size: 16px;
      line-height: 1.4;
      text-align: center;
      word-break: break-word;

      &-label {
        opacity: 0.6;
      }

      &-wrong {
        color: #ff8a8a;
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      &-btn {
        margin-top: 10px;
        padding: 8px 16px;
        font-size: 14px;
        background-color: #3f8f5f;
      }
    }

    &-inp {
      margin-top: 20px;

      textarea {
        display: block;
        width: 100%;
        min-height: 48px;
        padding: 10px 15px;
        font-size: 18px;
        font-family: inherit;
        line-height: 1.5;
        resize: none;
        overflow: hidden;
        // Grows with long answers where supported
        field-sizing: content;
        border: 1px solid #ff50c0;
        border-radius: 12px;
        box-sizing: border-box;

        &:focus {
          outline: none;
          box-shadow: 0 0 0 2px rgba(255, 80, 192, 0.25);
        }

        &.is-correct {
          border-color: #8fd19e;
          box-shadow: 0 0 0 2px rgba(143, 209, 158, 0.25);
        }

        &.is-wrong {
          border-color: #ff5050;
          box-shadow: 0 0 0 2px rgba(255, 80, 80, 0.25);
        }
      }
    }

    &-feedback {
      margin-top: 8px;
      font-size: 13px;
      opacity: 0.7;
    }

    &-btns {
      margin-top: 20px;
      display: flex;
      gap: 15px;
    }

    &-key {
      display: inline-block;
      min-width: 18px;
      margin-left: 6px;
      padding: 0 4px;
      font-size: 12px;
      line-height: 18px;
      border: 1px solid rgba(255, 255, 255, 0.5);
      border-radius: 4px;
      opacity: 0.8;
    }

    &-btns + &-btns {
      margin-top: 12px;
    }

    &-finish {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 15px;
      padding: 30px 0;
      text-align: center;

      &-title {
        font-size: 22px;
        color: #8fd19e;
      }

      &-btns {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 10px;
      }

      .app__content-btn {
        flex-basis: auto;
        padding: 0 30px;
      }
    }

    &-btn {
      flex-basis: 50%;
      height: 48px;
      background-color: #ff7f2e;

      &.show {
        flex-basis: 100%;
        background-color: #2d6cff;
      }

      &.voice {
        flex-basis: 100%;
        background-color: #8a4fff;

        &--on {
          background-color: #c53b3b;
        }
      }

      &.correct {
        background-color: #3f8f5f;
      }

      &.wrong {
        background-color: #c53b3b;
      }

      &:disabled {
        opacity: 0.4;
        cursor: default;
      }
    }

    &-help {
      margin: auto 0 0;
      padding-top: 20px;
      font-size: 12px;
      line-height: 1.6;
      opacity: 0.45;

      b {
        color: inherit;
        font-weight: 600;
      }
    }
  }

  &__tabs {
    display: none;
  }

  @media (max-width: 1200px) {
    padding: 20px;

    &__nav {
      max-height: calc(100vh - 40px);

      &.first {
        width: 240px;
      }
    }

    &__content {
      width: 360px;
      max-height: calc(100vh - 40px);
    }
  }

  // Narrow screens, and phones in landscape (an iPhone Pro Max is 932px wide there):
  // tabs on top, one panel at a time; padding keeps clear of the notch and the home indicator
  @media (max-width: 900px), (max-height: 500px) and (orientation: landscape) {
    height: 100dvh;
    flex-direction: column;
    padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right))
      max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left));
    gap: 10px;

    &__tabs {
      display: flex;
      flex-shrink: 0;
      gap: 6px;
      padding: 4px;
      background-color: rgba(255, 255, 255, 0.05);
      border-radius: 10px;
    }

    &__tab {
      flex: 1 1 0;
      padding: 10px 5px;
      font-size: 14px;
      background-color: transparent;

      &--active {
        background-color: rgba(255, 255, 255, 0.18);
      }
    }

    &__nav,
    &__content {
      display: none;
      flex: 1 1 auto;
      width: auto !important;
      min-height: 0;
      max-height: none;
      margin-left: 0 !important;
    }

    &--tab-categories &__nav.first,
    &--tab-words &__nav.second,
    &--tab-practice &__content {
      display: flex;
    }

    &__nav-title {
      height: auto;
      min-height: 44px;
    }

    &__nav-item-btn--typing {
      display: none;
    }

    &__content {
      padding: 15px;

      // The card sits in the middle, the buttons at the bottom within thumb reach
      &-label {
        margin-top: auto;
      }

      &-inp + &-btns {
        margin-top: auto;
        padding-top: 20px;
      }

      &-btn {
        height: 56px;
      }

      &-current {
        font-size: 22px;
      }

      &-translate {
        font-size: 18px;
      }

      // No typing on phones: just "Show answer" / "Next", and no keyboard shortcuts
      &-inp,
      &-key,
      &-help {
        display: none;
      }
    }
  }
}

b {
  color: #8fd19e;
  font-weight: 700;
}
</style>

