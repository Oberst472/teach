// A thin wrapper over the browser's speech recognition (Web Speech API)

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition

export const isVoiceSupported = Boolean(Recognition)

const ERRORS = {
    'not-allowed': 'The microphone is blocked. Allow it for this site in the browser settings.',
    'service-not-allowed': "Speech recognition isn't available here. On an iPhone open Teach in Safari, not from the Home Screen icon.",
    'audio-capture': 'No microphone found.',
    'no-speech': "Didn't hear anything. Try again.",
    'network': 'Speech recognition needs the internet. Check the connection.',
    'language-not-supported': "This browser can't recognize English speech.",
}

const START_TIMEOUT = 10000 // nothing was heard at all
const SILENCE_TIMEOUT = 2500 // a pause after the last word
const STOP_TIMEOUT = 1500 // the browser didn't confirm the stop

// Listens to one phrase. Calls onInterim(text) while it's being said, then exactly one of
// onResult(alternatives) or onError(message). Returns { stop, cancel }: stop() uses what was heard so far,
// cancel() drops it and calls nothing. `isLong` keeps listening through short pauses.
export const listen = function ({ isLong = false, onInterim, onResult, onError }) {
    const recognition = new Recognition()
    recognition.lang = 'en-GB'
    recognition.interimResults = true
    recognition.maxAlternatives = 5
    recognition.continuous = isLong

    let heard = []
    let error = ''
    let isFinished = false
    let timer = null

    const wait = function (callback, ms) {
        clearTimeout(timer)
        timer = setTimeout(callback, ms)
    }

    const finish = function () {
        if (isFinished) return
        isFinished = true
        clearTimeout(timer)
        if (heard.length) onResult(heard)
        else onError(ERRORS[error] || ERRORS['no-speech'])
    }

    const stop = function () {
        if (isFinished) return
        // Safari sometimes never reports the end
        wait(finish, STOP_TIMEOUT)
        recognition.stop()
    }

    const cancel = function () {
        isFinished = true
        clearTimeout(timer)
        recognition.abort()
    }

    recognition.onresult = function (event) {
        if (isFinished) return
        const results = Array.from(event.results)
        // Alternatives exist per piece of speech: with one piece take them all, otherwise join the best ones
        const alternatives = results.length === 1
            ? Array.from(results[0], item => item.transcript.trim())
            : [results.map(result => result[0].transcript.trim()).join(' ')]
        heard = [...new Set(alternatives.filter(Boolean))]
        if (heard.length) onInterim(heard[0])
        wait(stop, SILENCE_TIMEOUT)
    }
    recognition.onerror = (event) => {
        error = event.error
    }
    recognition.onend = finish

    wait(stop, START_TIMEOUT)
    try {
        recognition.start()
    } catch {
        finish()
    }

    return { stop, cancel }
}
