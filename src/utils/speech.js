const LANG_MAP = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
};

let currentAudio = null;
let queueCancelled = false;

/**
 * Rank browser voices so natural/neural voices (Google, Microsoft Natural/Online,
 * Apple Enhanced/Premium/Siri) are preferred over robotic fallback voices.
 */
function scoreVoice(voice, lang, bcp47) {
  let score = 0;
  const vLang = (voice.lang || '').toLowerCase();
  const vName = (voice.name || '').toLowerCase();

  if (vLang === bcp47.toLowerCase()) score += 100;
  else if (vLang.startsWith(lang.toLowerCase())) score += 60;
  else return -1;

  if (vName.includes('natural') || vName.includes('neural') || vName.includes('online')) score += 50;
  if (vName.includes('google')) score += 45;
  if (vName.includes('enhanced') || vName.includes('premium') || vName.includes('siri')) score += 40;
  if (
    vName.includes('pallavi') ||
    vName.includes('valluvar') ||
    vName.includes('swara') ||
    vName.includes('madhur') ||
    vName.includes('neerja') ||
    vName.includes('prabhat')
  ) {
    score += 35;
  }
  if (!voice.localService) score += 15;
  if (vName.includes('espeak') || vName.includes('robot')) score -= 40;

  return score;
}

export function getAvailableVoicesForLang(lang = 'en') {
  if (!isSpeechSupported()) return [];
  const bcp47 = LANG_MAP[lang] || 'en-IN';
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .map((voice) => ({ voice, score: scoreVoice(voice, lang, bcp47) }))
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.voice);
}

export function pickBestVoice(lang = 'en', preferredVoiceURI = '') {
  const candidates = getAvailableVoicesForLang(lang);
  if (candidates.length === 0) return null;
  if (preferredVoiceURI) {
    const exact = candidates.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }
  return candidates[0];
}

export function formatTextForNaturalSpeech(text = '') {
  return String(text)
    .replace(/[·—–]/g, ', ')
    .replace(/\s*→\s*/g, ', ')
    .replace(/\bUG\b/g, 'U G')
    .replace(/\bPG\b/g, 'P G')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildStepAudioClips(step, lang = 'en') {
  if (!step || (lang !== 'ta' && lang !== 'hi')) return [];
  const typeMap = {
    start: 'step_start',
    walk: 'step_walk',
    turn_left: 'step_turn_left',
    turn_right: 'step_turn_right',
    lift: 'step_lift',
    stairs: 'step_stairs',
    arrive: 'step_arrive',
  };
  const clipKey = typeMap[step.type] || 'step_walk';
  const clips = [`/audio/${lang}/${clipKey}.mp3`];
  if ((step.type === 'arrive' || step.type === 'start') && step.toNodeId) {
    clips.push(`/audio/${lang}/loc_${step.toNodeId}.mp3`);
  }
  return clips;
}

export function stopSpeaking() {
  queueCancelled = true;
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio = null;
    }
  } catch {
    // Ignore cleanup errors
  }
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function playAudioQueue(urls, { rate = 1.0, onStart = null, onEnd = null }) {
  queueCancelled = false;
  let index = 0;

  const playNext = () => {
    if (queueCancelled || index >= urls.length) {
      currentAudio = null;
      onEnd?.();
      return;
    }
    const url = urls[index++];
    try {
      const audio = new Audio(url);
      currentAudio = audio;
      audio.playbackRate = Math.max(0.7, Math.min(1.4, Number(rate) || 1.0));
      if (index === 1) {
        audio.onplay = () => onStart?.();
      }
      audio.onended = () => playNext();
      audio.onerror = () => playNext();
      audio.play().catch(() => {
        currentAudio = null;
        onEnd?.();
      });
    } catch {
      playNext();
    }
  };

  playNext();
}

export function speakInstruction({
  text,
  lang = 'en',
  rate = 1.0,
  voiceURI = '',
  audioClips = [],
  prerecordedUrl = '',
  onStart = null,
  onEnd = null,
}) {
  stopSpeaking();
  if (!text && (!audioClips || audioClips.length === 0)) {
    return { supported: true, fallback: false };
  }

  // Prefer bundled natural neural MP3 audio for Tamil and Hindi when available
  // (works reliably even on Windows/browsers without local Tamil/Hindi TTS packs)
  if ((lang === 'ta' || lang === 'hi') && !voiceURI && Array.isArray(audioClips) && audioClips.length > 0) {
    playAudioQueue(audioClips, { rate, onStart, onEnd });
    return {
      supported: true,
      fallback: false,
      voiceName: lang === 'ta' ? 'Pallavi Neural (Tamil)' : 'Swara Neural (Hindi)',
    };
  }

  const bcp47 = LANG_MAP[lang] || 'en-IN';
  const spokenText = formatTextForNaturalSpeech(text);

  if (isSpeechSupported() && spokenText) {
    try {
      const matchedVoice = pickBestVoice(lang, voiceURI);

      if (matchedVoice || lang === 'en') {
        const utterance = new SpeechSynthesisUtterance(spokenText);
        utterance.lang = matchedVoice?.lang || bcp47;
        utterance.rate = Math.max(0.7, Math.min(1.4, Number(rate) * 0.96));
        utterance.pitch = 1.02;
        if (matchedVoice) utterance.voice = matchedVoice;
        utterance.onstart = () => onStart?.();
        utterance.onend = () => onEnd?.();
        utterance.onerror = () => onEnd?.();
        window.speechSynthesis.speak(utterance);
        return {
          supported: true,
          fallback: false,
          voiceName: matchedVoice?.name || bcp47,
        };
      }
    } catch {
      // Fall through to prerecorded fallback
    }
  }

  if (Array.isArray(audioClips) && audioClips.length > 0) {
    playAudioQueue(audioClips, { rate, onStart, onEnd });
    return { supported: true, fallback: true };
  }

  if (prerecordedUrl) {
    playAudioQueue([prerecordedUrl], { rate, onStart, onEnd });
    return { supported: true, fallback: true };
  }

  return { supported: false, fallback: true };
}

export function isVoiceRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createVoiceRecognizer({ lang = 'en', onResult, onError, onEnd }) {
  if (!isVoiceRecognitionSupported()) return null;
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRec();
  recognition.lang = LANG_MAP[lang] || 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    onResult?.(transcript);
  };
  recognition.onerror = (event) => {
    onError?.(event.error || 'unknown');
  };
  recognition.onend = () => {
    onEnd?.();
  };

  return recognition;
}
