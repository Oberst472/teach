// Compares what the browser heard with the English side of a card. Things that sound the same
// but are written differently (I'm / I am, 7 / seven, favourite / favorite, part-time / part time)
// are equal; a missing or a wrong word is not.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const ORDINALS = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }

const numberToWords = (n) => {
    if (n === 100) return 'one hundred'
    if (n < 20) return ONES[n]
    return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '')
}

const ordinalToWords = (n) => numberToWords(n).replace(/\w+$/, word =>
    ORDINALS[word] || (word.endsWith('y') ? `${word.slice(0, -1)}ieth` : `${word}th`))

// Other spellings of the same word; the recognizer may use either
const SPELLINGS = Object.fromEntries(`
favourite favorite, colour color, neighbour neighbor, neighbours neighbors, honour honor, humour humor, behaviour behavior,
flavour flavor, labour labor, rumour rumor, harbour harbor, centre center, theatre theater, metre meter, metres meters, litre liter,
realise realize, realised realized, realises realizes, organise organize, organised organized, organising organizing,
criticise criticize, criticised criticized, criticising criticizing, apologise apologize, apologised apologized,
recognise recognize, recognised recognized, memorise memorize, memorised memorized,
travelled traveled, travelling traveling, traveller traveler, cancelled canceled, cancelling canceling,
instalment installment, instalments installments, jewellery jewelry, grey gray, cosy cozy, tyre tire, pyjamas pajamas,
programme program, catalogue catalog, licence license, practise practice, practising practicing, diarrhoea diarrhea,
maths math, mum mom, mummy mommy, okay ok, whilst while, learnt learned, dreamt dreamed, someone somebody, sb somebody, sth something
`.split(',').map(pair => pair.trim().split(' ')))

const WORDS = { "can't": 'can not', cannot: 'can not', "won't": 'will not', "shan't": 'shall not', gonna: 'going to', wanna: 'want to', "o'clock": '' }

// Splits text into comparable words. `s` says how to read 's, which can be "is", "has" or a possessive
const toWords = function (text, s = "'s") {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[’‘`]/g, "'")
        .replace(/[$£€](\d+)/g, (match, n) => `${n} ${{ $: 'dollars', '£': 'pounds', '€': 'euros' }[match[0]]}`)
        .replace(/%/g, ' percent ')
        .replace(/&/g, ' and ')
        .replace(/(\d+):00\b/g, '$1')
        .replace(/(\d+):(\d\d)\b/g, '$1 $2')
        .replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, (match, n) => ordinalToWords(Number(n)))
        .replace(/\b\d{1,3}\b/g, n => Number(n) <= 100 ? numberToWords(Number(n)) : n)
        .replace(/[^a-z0-9' ]/g, ' ')
        .split(/\s+/)
        .flatMap(word => {
            const clean = word.replace(/^'+|'+$/g, '')
            const plain = WORDS[clean] ?? clean
                .replace(/n't$/, ' not').replace(/'m$/, ' am').replace(/'re$/, ' are').replace(/'ll$/, ' will').replace(/'ve$/, ' have')
                .replace(/^(?!one's$|let's$)(.+)'s$/, `$1${s}`)
            return plain.split(' ')
        })
        .filter(Boolean)
        .map(word => SPELLINGS[word] || word)
}

const S_READINGS = ["'s", ' is', ' has']
const join = (words) => words.join('').replace(/'/g, '')

const isSentence = (text) => /[.?!]\s*$/.test(text)

// "secondary/high school" → "secondary school", "high school"
const expandSlash = function (text) {
    const match = text.match(/[^\s/]+(?:\/[^\s/]+)+/)
    if (!match) return [text]
    return match[0].split('/').flatMap(option => expandSlash(text.replace(match[0], () => option)))
}

// Every way to say the card: its first line (after <br> goes an example or a note), with or without
// the parts in brackets, and each of the alternatives of "thin / skinny" or "mother, mum"
export const spokenVariants = function (html = '') {
    const line = html.split(/<br\s*\/?>/i)[0].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
    const variants = [line.replace(/\([^)]*\)/g, ' '), line.replace(/[()]/g, '')]
        .flatMap(text => text.split(/\s\/\s/))
        // In a sentence a comma is just a comma
        .flatMap(text => isSentence(text) ? [text] : [text, ...text.split(',')])
        .flatMap(expandSlash)
        // "to trust sb" can be said as "to trust"
        .flatMap(text => [text, text.replace(/\b(sb|sth)\b/g, ' ')])
        .map(text => text.replace(/\s+/g, ' ').trim())
    return [...new Set(variants)].filter(text => toWords(text).length)
}

// A single word or a construction can be said with or without "to" or an article
const withoutStart = (words) => words.length > 1 && ['to', 'too', 'two', 'a', 'an', 'the'].includes(words[0]) ? words.slice(1) : words

// Both sides as lists of words, for every reading of 's
const readings = function (heard, variant) {
    const strip = isSentence(variant) ? words => words : withoutStart
    // "to do one's homework" is usually said as "to do my homework"
    const said = /\bone['’]s\b/.test(variant) ? heard.replace(/\b(my|your|his|her|our|their)\b/gi, "one's") : heard
    return S_READINGS.flatMap(a => S_READINGS.map(b => ({
        heard: strip(toWords(said, a)),
        target: strip(toWords(variant, b)),
        said,
        s: a,
    })))
}

export const isSpokenCorrectly = (heard, variants) => variants.some(variant =>
    readings(heard, variant).some(({ heard, target }) => heard.length && join(heard) === join(target)))

// Marks which positions of `a` belong to the longest common subsequence with `b`
const commonWords = function (a, b) {
    const size = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
    for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
            size[i][j] = a[i] === b[j] ? size[i + 1][j + 1] + 1 : Math.max(size[i + 1][j], size[i][j + 1])
        }
    }
    const marks = Array(a.length).fill(false)
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
        if (a[i] === b[j]) {
            marks[i++] = true
            j++
        } else if (size[i + 1][j] >= size[i][j + 1]) i++
        else j++
    }
    return marks
}

// The heard phrase closest to the card, word by word: [{ text, isRight }]
export const compareSpoken = function (heardList, variants) {
    let best = { score: -Infinity, words: [] }
    for (const heard of heardList) {
        const shown = heard.trim().split(/\s+/).filter(Boolean)
        for (const variant of variants) {
            for (const { target, said, s } of readings(heard, variant)) {
                const parts = said.trim().split(/\s+/).filter(Boolean).map(word => toWords(word, s))
                const flat = parts.flat()
                const marks = commonWords(flat, target)
                const score = marks.filter(Boolean).length * 2 - flat.length - target.length
                if (score <= best.score) continue
                let index = 0
                best = {
                    score,
                    words: shown.map((text, i) => {
                        const own = marks.slice(index, index += parts[i].length)
                        return { text, isRight: own.every(Boolean) }
                    }),
                }
            }
        }
    }
    return best.words
}
