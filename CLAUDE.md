# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A small Vue 3 + Vite single-page app for drilling English vocabulary flashcards with Russian translations. Deployed to GitHub Pages at https://oberst472.github.io/teach/.

## Commands

- `npm run dev` — start the Vite dev server
- `npm run build` — production build into `dist/`
- `npm run renumber` — regenerate every card's `id` and `number` in the vocabulary JSON
- `npm run deploy` — publish `dist/` to the `gh-pages` branch by hand (run `build` first)

Deployment is normally automatic: `.github/workflows/deploy.yml` builds and publishes `dist/` to `gh-pages` on every push to `master`.

There are no tests, linter, or type-checker configured. `<script setup lang="ts">` blocks are transpiled by Vite/esbuild only (TypeScript is not a dependency), so type errors are not caught.

## Architecture

- `src/App.vue` holds almost all app logic and state in a single `reactive` `data` object: category selection, random word picking, prompt reveal, and keyboard shortcuts (`keyup` listener outside the input: 1/Space/Enter reveal the answer, 2 starts or stops voice input; inside the answer input 1/2/3/4 act as hotkeys only while it is empty or the card is already answered, an empty Enter reveals the answer and a typed one checks it). There is no Next button: Correct / Incorrect are disabled until the answer is visible (`data.hidePrompt` false), and grading is what moves to the next card. A correctly typed answer moves on by itself; after a wrong one Enter goes to the next card; after a merely revealed answer Enter does nothing, so the card has to be graded.
- Word selection draws randomly without replacement from `data.els` (a deep copy of the current category); each new round refills it from `data.defaultEls`, minus the cards in `data.learned`. The Correct button (or a correctly typed answer) adds a card to `data.learned`, removing it from the deck until the category is changed or restarted; Incorrect keeps it. When every card is learned the panel shows a finish screen. Hotkeys: 3 = correct, 4 = incorrect.
- Layout is responsive: three columns (categories, words, practice panel) on wide screens, narrower columns below 1200px, and below 900px (or in phone landscape, height up to 500px) a tab bar (`data.mobileTab`) shows one panel at a time, padded by the iPhone safe-area insets (`viewport-fit=cover` in `index.html`), with the practice buttons pinned to the bottom; choosing a category switches to the practice tab, and the answer input and "Typing practice" button are hidden (flashcard mode: Show answer, then Correct / Incorrect).
- "Change algorithm" (`isAlgorithmChanged`) swaps which side (`original` vs `translate`) is shown as the question.
- The active category persists in `localStorage` (`activeCategoryWord`). The "✓ Я прошёл" button stores today's date for the active category in `localStorage` (`completedCategories`: `{ [category key]: ISO date }`; pressing again overwrites it), and the sidebar shows a badge per category ("сегодня", "3 дня назад"), coloured by age: up to 3 days, up to 7, older. Week headers show a summary badge (`groupDone`): the most recent date among its groups, prefixed with "2/4" while not every group is done.
- Voice answers (RU → EN only): the 🎤 Speak button (hotkey 2) listens through the browser's Web Speech API (`src/voice/recognition.js`; the button is hidden where it's missing) and `src/voice/match.js` compares the text with `original`, ignoring spelling-only differences (I'm / I am, 7 / seven, British / American) but not missing words. A match counts as a correct answer; a mismatch isn't graded: the wrong words are marked and the user can try again, press "I said it right" or show the answer.
- `src/components/sections/keyboard/index.vue` (`SectionKeyboard`) is a typing-practice overlay: it shuffles the current category's cards and, one at a time, shows the Russian as a hint while the English is typed letter by letter (green/red). It uses the card's `typingOriginal` / `typingTranslate` sentence, or the first line (before `<br>`) of `original` / `translate` when there is none. Once a phrase is typed it highlights the `<b>` part, shows the card itself as a note and moves on after a pause (Enter skips it). Mistakes are counted per card, not per letter.

## Vocabulary data

Each week is its own file, `src/jsons/en/weeks/week_N.json`. `src/jsons/en/index.js` loads them all with `import.meta.glob`, sorts them by week number, and exports `en`: an object whose keys (`week_N`) are the categories shown in the sidebar. To add a week, just create a new `week_N.json`; gaps in the numbering are fine. `src/jsons/en/idioms.json` is the `idioms` category, added after the weeks: a `{ description, items }` object whose description lists the idioms with their meanings and whose items are example sentences using them. Weeks 1–20 were deleted (there are no weeks 8 and 15); their content lives on in combined categories, one set per range: weeks 1–12, 13–16 and 17–20 (`… weeks 13-16`, files `…_weeks_13_16.json` and so on, built the same way as the 1–12 set): `words_weeks_1_12.json` (`words weeks 1-12`, a flat list of every word from those weeks). `prepositions_phrasal_verbs_weeks_1_12.json` (the `prepositions & phrasal verbs weeks 1-12` category) is a flat list with one short example sentence for each preposition entry from weeks 1–12, followed by one for each phrasal verb entry; `on_in_at.json` (the `on in at` category) holds 50 sentences for practising the time prepositions on / in / at. A flat category can also be an object `{ description, items }` (as `on_in_at.json` is) to show a rules description above its word list. `it_words.json` (the `it words` category) is a flat list of IT vocabulary. `cooking_and_serving.json` (the `cooking and serving` category) is a flat list of kitchenware words, each with an example sentence after `<br>`. `normal_vs_advanced.json` (the `normal vs advanced` category) is a flat list in the same style of formal equivalents of everyday words; the everyday word is given on the Russian side, e.g. `(= so)`. `useful_phrases.json` (the `useful phrases` category) is a flat list of sentence patterns: each card is an example sentence with the pattern in `<b>`, and after `<br>` the pattern itself in `<small>`. `hand_road_memorize.json` (the `hand, road, memorize` category) is a `{ description, items }` object: the parts of the hand, then road and street words, each with an example sentence after `<br>`, then cards and practice sentences for memorize / remember / recall; the description explains the difference between these three verbs. `grammar.json` (the `grammar` category, last in the sidebar) holds the grammar explanations of all weeks, one group per topic, in week order: `{ title, description, items: [] }`. They are rules only, without cards; for such a topic `App.vue` (`hasCards`) hides the practice controls and on narrow screens opens the word list tab. Add new grammar topics here, not to a week file. `present_tenses.json` (the `present tenses` category) is a flat list: suggestions with why don't you / we / they, plus questions with why does / why doesn't. Words are objects of the form:

```js
{ id: 1, number: 1, original: '...', translate: '...', isActive: true }
```

- `id` is 1, 2, 3… within its list (a group or a flat category), hidden cards included; it is unique only inside that list, not across the project. `number` is the card's position among the visible cards of its list, shown before the word in the word list and as "№ N" on the practice card; hidden cards have none. Both are generated: after adding, reordering or hiding words run `npm run renumber` (`scripts/renumber.mjs`) instead of editing them by hand.

- `original` is the prompt side, `translate` is the answer side. Both are rendered with `v-html`, so `<b>...</b>` can be used for highlighting (styled green globally); the keyboard overlay strips `<b>` tags. Anything after the first `<br>` is an example or a note: a typed answer may be only the text before it (`acceptedAnswers` in `App.vue`).
- Each week file is an array of groups, `[{ title: 'words', items: [...] }, { title: 'prepositions', items: [...] }, { title: 'phrasal verbs', items: [...] }]`. (`App.vue` also still accepts a plain array of words as a category.) A group may have an optional `description` HTML string (see `grammar.json`), shown at the top of the word list when that group is selected. The sidebar shows the key as a header with the groups nested under it, and groups categories into collapsible root folders at the top (`FOLDERS` in `App.vue`: `365.1-12` holds the `… weeks 1-12` categories, `365.13-16` and `365.17-20` the matching `… weeks N-M` ones, `weeks` holds every `week_N`; a folder opens automatically when the stored category is inside it); `App.vue` flattens them via the `categories` computed into keys like `week_1 / words`, which is also what gets stored in `localStorage`.
- `typingOriginal` / `typingTranslate` (optional, always both) are a short example sentence and its translation, used only by typing practice, with the word in `<b>` on both sides. Give them to every new card whose `original` is a single word or construction; cards that are already sentences don't need them.
- The first selectable category is the default when nothing is stored yet.
- `isActive: false` is a soft delete: the word stays in the JSON but `App.vue` (`activeOnly`) hides it everywhere — sidebar counts, word list, practice and typing. To remove a learned word, set the flag instead of deleting it.

## Notes

- `vite.config.js` sets an absolute `base` pointing at the GitHub Pages URL; keep it in mind if asset paths break locally or when changing the deploy target.
- `/favicon.svg` is served from `public/`.
- Styles are SCSS with BEM-style class names (`app__nav-item--active`), scoped by block name rather than `scoped` attributes.
