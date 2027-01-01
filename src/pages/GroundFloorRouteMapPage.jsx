import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mic, MicOff, Volume2, VolumeX, ArrowLeft } from 'lucide-react';
import { saveLanguage } from '../i18n';
import { createVoiceRecognizer, getAvailableVoicesForLang, isVoiceRecognitionSupported, speakInstruction, stopSpeaking } from '../utils/speech';

const PLACES = {
  here: ['You are here (C Block)', 440, 505],
  ent: ['Entrance', 470, 725, [394, 727, 162, 48], ['Entrance', 'RVSDCH']],
  rec: ['Reception', 340, 724, [172, 698, 168, 50], ['Reception']],
  wait2: ['Waiting area (near entrance)', 610, 724, [610, 698, 192, 50], ['Waiting area']],
  implant: ['Implant (Elite Centre), B Block', 250, 620, [124, 592, 126, 66], ['Implant', 'Elite Centre']],
  om: ['1 · Oral Medicine & Oral Diagnosis, D Block', 715, 620, [715, 568, 106, 96], ['1'], 'g'],
  ug2: ['2a · Periodontology UG Clinic', 450, 464, [330, 432, 120, 56], ['2a'], 'y'],
  pg2: ['2b · Periodontology PG Clinic', 490, 464, [490, 426, 104, 56], ['2b'], 'y'],
  male: ['Male restroom', 450, 412, [356, 394, 94, 34], ['Male WC']],
  st1: ['Stairs to first floor (near X-ray)', 478, 365, [438, 340, 40, 50], ['▲']],
  xray: ['X-ray', 430, 315, [325, 291, 105, 42], ['X-ray']],
  lift: ['Lift', 515, 315, [515, 294, 64, 40], ['Lift']],
  ug3: ['3a · Oral Surgery UG Clinic', 515, 246, [515, 220, 162, 54], ['3a'], 'p'],
  wait1: ['Waiting area (near 3a)', 548, 203, [548, 138, 114, 66], ['Waiting', 'area']],
  anat: ['Anatomy', 368, 208, [222, 176, 146, 56], ['Anatomy']],
  female: ['Female restroom', 447, 108, [336, 66, 111, 58], ['Female', 'restroom']],
  st2: ['Stairs to first floor (far end)', 490, 88, [476, 56, 28, 44], ['▲']],
  pg3: ['3b · Oral Surgery PG Clinic', 675, 124, [626, 60, 98, 64], ['3b'], 'p'],
};

const NAMES = {
  here: ['You are here', 'நீங்கள் இங்கே', 'आप यहाँ हैं'],
  ent: ['Entrance', 'நுழைவாயில்', 'प्रवेश द्वार'],
  rec: ['Reception', 'வரவேற்பு', 'स्वागत कक्ष'],
  wait2: ['Waiting area', 'காத்திருப்பு பகுதி', 'प्रतीक्षा क्षेत्र'],
  wait1: ['Waiting area', 'காத்திருப்பு பகுதி', 'प्रतीक्षा क्षेत्र'],
  implant: ['Implant Centre', 'இம்பிளாண்ட் மையம்', 'इम्प्लांट केंद्र'],
  om: ['Oral Medicine', 'வாய் நோய் மருத்துவம்', 'मुख रोग'],
  ug2: ['Gums (UG)', 'ஈறு (UG)', 'मसूड़े (UG)'],
  pg2: ['Gums (PG)', 'ஈறு (PG)', 'मसूड़े (PG)'],
  ug3: ['Oral Surgery (UG)', 'வாய் அறுவை (UG)', 'मुख शल्य (UG)'],
  pg3: ['Oral Surgery (PG)', 'வாய் அறுவை (PG)', 'मुख शल्य (PG)'],
  male: ['Men’s toilet', 'ஆண்கள் கழிவறை', 'पुरुष शौचालय'],
  female: ['Women’s toilet', 'பெண்கள் கழிவறை', 'महिला शौचालय'],
  st1: ['Stairs', 'படிக்கட்டு', 'सीढ़ियाँ'],
  st2: ['Stairs', 'படிக்கட்டு', 'सीढ़ियाँ'],
  xray: ['X-ray', 'எக்ஸ்-ரே', 'एक्स-रे'],
  lift: ['Lift', 'மின்தூக்கி', 'लिफ़्ट'],
  anat: ['Anatomy', 'உடற்கூறியல்', 'शरीर रचना'],
};

const WORDS = {
  from: ['From', 'எங்கிருந்து', 'कहाँ से'],
  to: ['To', 'எங்கு', 'कहाँ तक'],
  swap: ['Swap', 'மாற்று', 'अदला-बदली'],
  reset: ['Reset', 'மீட்டமை', 'रीसेट'],
  go: ['Start walking', 'நடக்கத் தொடங்கவும்', 'चलना शुरू करें'],
  s: ['Go straight', 'நேராகச் செல்லவும்', 'सीधे चलें'],
  l: ['Turn left', 'இடதுபுறம் திரும்பவும்', 'बाएँ मुड़ें'],
  r: ['Turn right', 'வலதுபுறம் திரும்பவும்', 'दाएँ मुड़ें'],
  b: ['Turn back', 'பின்னால் திரும்பவும்', 'पीछे मुड़ें'],
  end: ['Arrived', 'வந்துவிட்டீர்கள்', 'पहुँच गए'],
  fount: ['Fountain', 'நீரூற்று', 'फ़व्वारा'],
  block: ['Block', 'பிளாக்', 'ब्लॉक'],
};

const DEPT_LABELS = {
  om: [
    'Oral Medicine & Oral Diagnosis',
    'வாய் நோய் மற்றும் பல் மருத்துவம் அறிதல்',
    'मुख रोग एवं मौखिक निदान विभाग',
  ],
  2: [
    'Periodontology & Implantology',
    'ஈறு மற்றும் எலும்பு நோய் மருத்துவ பிரிவு',
    'मसूडों एवं हड्डियों के रोग तथा प्रत्यारोपण विभाग',
  ],
  3: [
    'Oral & Maxillofacial Surgery',
    'வாய் மற்றும் முகம், தாடை அறுவை சிகிச்சை துறை',
    'मुख एवं मैक्सिलोफेशियल शल्य चिकित्सा विभाग',
  ],
};

const NUM = { om: '1', ug2: '2a', pg2: '2b', ug3: '3a', pg3: '3b' };

const JUNCTIONS = {
  fb: [470, 670],
  fl: [420, 620],
  fr: [520, 620],
  ft: [470, 570],
  h: [470, 505],
  j: [470, 498],
  k: [470, 464],
  m: [470, 412],
  n: [490, 378],
  s: [490, 365],
  x: [490, 315],
  a3: [490, 246],
  w: [490, 203],
  an: [490, 208],
  top: [490, 130],
  fe: [490, 108],
  e1: [666, 498],
  e2: [666, 620],
  b3: [675, 130],
};

const BASE_EDGES =
  'ent-rec ent-wait2 ent-fb fb-fl fb-fr fl-ft fr-ft fl-implant fr-e2 e2-om ft-h h-here h-j j-e1 e1-e2 j-k k-ug2 k-pg2 k-m m-male m-n n-s s-st1 s-x x-xray x-lift x-a3 a3-ug3 a3-an an-anat an-w w-wait1 w-top top-b3 b3-pg3 top-fe fe-female fe-st2'
    .split(' ')
    .map((e) => e.split('-'));

const QUICK_TILES = [
  { id: 'om', icon: '1', cls: 'bg-[#c9ced3] text-[#111]' },
  { id: 'ug2', icon: '2a', cls: 'bg-[#ffd62e] text-[#111]' },
  { id: 'pg2', icon: '2b', cls: 'bg-[#ffd62e] text-[#111]' },
  { id: 'ug3', icon: '3a', cls: 'bg-[#ff9d92] text-[#111]' },
  { id: 'pg3', icon: '3b', cls: 'bg-[#ff9d92] text-[#111]' },
  { id: 'implant', icon: '🦷', cls: '' },
  { id: 'xray', icon: '🩻', cls: '' },
  { id: 'lift', icon: '🛗', cls: '' },
  { id: 'male', icon: '🚹', cls: '' },
  { id: 'female', icon: '🚺', cls: '' },
  { id: 'rec', icon: '🛎️', cls: '' },
  { id: 'anat', icon: '🫀', cls: '' },
  { id: 'st1', icon: '🪜', cls: '' },
  { id: 'ent', icon: '🚪', cls: '' },
  { id: 'wait2', icon: '🪑', cls: '' },
];

const LANG_CODES = ['en', 'ta', 'hi'];

export function GroundFloorRouteMapPage() {
  const { t, i18n } = useTranslation();
  const langIdx = Math.max(0, LANG_CODES.indexOf(i18n.language || 'en'));

  const [fromId, setFromId] = useState('here');
  const [toId, setToId] = useState('om');
  const [activeField, setActiveField] = useState('to');
  const [herePos, setHerePos] = useState([440, 505]);
  const [edges, setEdges] = useState(BASE_EDGES);
  const [dragging, setDragging] = useState(false);

  // Voice & Audio
  const [isListening, setIsListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');
  const [audioMuted, setAudioMuted] = useState(true);
  const [voices, setVoices] = useState(() => getAvailableVoicesForLang(LANG_CODES[langIdx]));
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const svgRef = useRef(null);
  const recognizerRef = useRef(null);

  useEffect(() => {
    const code = LANG_CODES[langIdx];
    const refreshVoices = () => {
      const list = getAvailableVoicesForLang(code);
      setVoices(list);
      setSelectedVoiceURI((prev) =>
        list.some((v) => v.voiceURI === prev) ? prev : list[0]?.voiceURI || ''
      );
    };
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      };
    }
  }, [langIdx]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      try {
        recognizerRef.current?.stop();
      } catch {
        // Ignore cleanup
      }
    };
  }, []);

  const pos = (id) => {
    if (id === 'here') return herePos;
    if (JUNCTIONS[id]) return JUNCTIONS[id];
    return [PLACES[id][1], PLACES[id][2]];
  };

  const dist = (a, b) => Math.hypot(pos(a)[0] - pos(b)[0], pos(a)[1] - pos(b)[1]);
  const shortName = (id) => (NUM[id] ? `${NUM[id]} · ` : '') + NAMES[id][langIdx];

  const path = useMemo(() => {
    if (fromId === toId) return [fromId];
    const d = { [fromId]: 0 };
    const prev = {};
    const open = new Set([fromId]);
    while (open.size) {
      const u = [...open].sort((p, q) => d[p] - d[q])[0];
      open.delete(u);
      if (u === toId) break;
      for (const [p, q] of edges) {
        const v = p === u ? q : q === u ? p : null;
        if (!v || (PLACES[u] && u !== fromId && u !== 'ent' && u !== 'here')) continue;
        const alt = d[u] + dist(u, v);
        if (alt < (d[v] ?? Infinity)) {
          d[v] = alt;
          prev[v] = u;
          open.add(v);
        }
      }
    }
    if (prev[toId] === undefined) return [fromId];
    const out = [toId];
    while (out[0] !== fromId) {
      out.unshift(prev[out[0]]);
    }
    return out;
  }, [fromId, toId, edges, herePos]);

  const { steps, stepAudioClips } = useMemo(() => {
    if (fromId === toId || path.length < 2) return { steps: [], stepAudioClips: [] };
    const out = [];
    const clips = [];
    const code = LANG_CODES[langIdx];
    const hasClipLang = code === 'ta' || code === 'hi';
    let last = null;
    let fountain = false;
    for (let i = 1; i < path.length; i++) {
      const u = path[i - 1];
      const v = path[i];
      if (u[0] === 'f' && u !== 'female' && v[0] === 'f' && v !== 'female') {
        fountain = true;
        continue;
      }
      const [ax, ay] = pos(u);
      const [bx, by] = pos(v);
      const len = dist(u, v) || 1;
      const h = [(bx - ax) / len, (by - ay) / len];
      if (!last) {
        out.push(['●', WORDS.go[langIdx]]);
        if (hasClipLang) clips.push(`/audio/${code}/step_start.mp3`);
      } else {
        const cross = last[0] * h[1] - last[1] * h[0];
        const dot = last[0] * h[0] + last[1] * h[1];
        const turn = dot > 0.7 ? null : dot < -0.7 ? 'b' : cross > 0 ? 'r' : 'l';
        const icon = { s: '↑', l: '←', r: '→', b: '↓' }[turn || 's'];
        if (fountain) {
          out.push([icon, `${WORDS.fount[langIdx]}: ${WORDS[turn || 's'][langIdx]}`]);
          if (hasClipLang) clips.push(`/audio/${code}/fount_${turn || 's'}.mp3`);
        } else if (turn) {
          out.push([icon, WORDS[turn][langIdx]]);
          if (hasClipLang) {
            const turnKey =
              turn === 'l'
                ? 'step_turn_left'
                : turn === 'r'
                ? 'step_turn_right'
                : turn === 'b'
                ? 'step_turn_back'
                : 'step_walk';
            clips.push(`/audio/${code}/${turnKey}.mp3`);
          }
        }
      }
      last = h;
      fountain = false;
    }
    const destId = path[path.length - 1];
    out.push(['✓', `${WORDS.end[langIdx]}: ${shortName(destId)}`]);
    if (hasClipLang) {
      clips.push(`/audio/${code}/step_arrive.mp3`);
      clips.push(`/audio/${code}/map_${destId}.mp3`);
    }
    return { steps: out, stepAudioClips: clips };
  }, [path, fromId, toId, langIdx, herePos]);

  // Speak summary when unmuted
  useEffect(() => {
    if (audioMuted || steps.length === 0) {
      stopSpeaking();
      return;
    }
    const text = steps.map(([, s]) => s).join(', ');
    speakInstruction({
      text,
      lang: LANG_CODES[langIdx],
      rate: 1.0,
      voiceURI: selectedVoiceURI,
      audioClips: stepAudioClips,
    });
  }, [steps, stepAudioClips, audioMuted, langIdx, selectedVoiceURI]);

  const moveHere = (x, y) => {
    let best = null;
    for (const [u, v] of BASE_EDGES) {
      if (u === 'here' || v === 'here') continue;
      const [ax, ay] = JUNCTIONS[u] || [PLACES[u][1], PLACES[u][2]];
      const [bx, by] = JUNCTIONS[v] || [PLACES[v][1], PLACES[v][2]];
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      const px = ax + t * dx;
      const py = ay + t * dy;
      const d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { u, v, px, py, d };
    }
    if (!best) return;
    let nx = Math.round(best.px);
    let ny = Math.round(best.py);
    const allIds = [...Object.keys(JUNCTIONS), ...Object.keys(PLACES)];
    if (
      allIds.some((i) => {
        if (i === 'here') return false;
        const [ix, iy] = JUNCTIONS[i] || [PLACES[i][1], PLACES[i][2]];
        return Math.hypot(ix - nx, iy - ny) < 2;
      })
    ) {
      nx += 2;
      ny += 2;
    }
    setHerePos([nx, ny]);
    setEdges(
      BASE_EDGES.filter((e) => !e.includes('here') && !(e[0] === best.u && e[1] === best.v)).concat([
        [best.u, 'here'],
        ['here', best.v],
      ])
    );
    setFromId('here');
  };

  const getSvgPoint = (e) => {
    if (!svgRef.current) return [440, 505];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svgRef.current.getScreenCTM().inverse());
    return [p.x, p.y];
  };

  const choosePlace = (id) => {
    if (activeField === 'from') setFromId(id);
    else setToId(id);
    setActiveField('to');
  };

  const handleReset = () => {
    setEdges(BASE_EDGES);
    setHerePos([440, 505]);
    setFromId('here');
    setToId('om');
    setActiveField('to');
  };

  const handleSwap = () => {
    setFromId(toId);
    setToId(fromId);
  };

  const handleLangChange = (idx) => {
    const code = LANG_CODES[idx];
    i18n.changeLanguage(code);
    saveLanguage(code);
  };

  const handleVoice = () => {
    setVoiceMsg('');
    if (!isVoiceRecognitionSupported()) {
      setVoiceMsg(t('home.voiceNotSupported'));
      return;
    }
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }
    const rec = createVoiceRecognizer({
      lang: LANG_CODES[langIdx],
      onResult: (transcript) => {
        setIsListening(false);
        const q = transcript.trim().toLowerCase();
        const foundId = Object.keys(NAMES).find((id) => {
          if (id === 'here') return false;
          const code = (NUM[id] || '').toLowerCase();
          return (
            (code && q.includes(code)) ||
            NAMES[id].some((label) => label.toLowerCase().includes(q) || q.includes(label.toLowerCase()))
          );
        });
        if (foundId) {
          setToId(foundId);
          setActiveField('to');
        } else {
          setVoiceMsg(t('home.voiceNoMatch'));
        }
      },
      onError: () => {
        setIsListening(false);
        setVoiceMsg(t('home.voicePermissionDenied'));
      },
      onEnd: () => setIsListening(false),
    });
    if (rec) {
      recognizerRef.current = rec;
      setIsListening(true);
      try {
        rec.start();
      } catch {
        setIsListening(false);
      }
    }
  };

  const deptHeading =
    DEPT_LABELS[toId]?.[langIdx] ||
    (/g2$/.test(toId) ? DEPT_LABELS[2][langIdx] : /g3$/.test(toId) ? DEPT_LABELS[3][langIdx] : '');

  const [fromX, fromY] = pos(fromId);
  const [toX, toY] = pos(toId);

  return (
    <div className="min-h-screen bg-[#eef3f6] text-[#14222e] pb-safe pt-safe">
      <main className="max-w-[1080px] mx-auto p-2.5 grid gap-2.5 grid-cols-1 md:grid-cols-[360px_minmax(0,1fr)] items-start">
        {/* Left Column Controls + Tiles + Steps */}
        <div className="space-y-2.5">
          {/* Top Bar */}
          <section className="bg-white rounded-2xl p-2.5 space-y-2 shadow-xs border border-[#d5dee5]">
            <div className="flex items-center gap-1.5">
              <Link
                to="/home"
                className="w-10 h-10 rounded-xl border-2 border-[#d5dee5] flex items-center justify-center hover:bg-[#EAF7EF] shrink-0"
                aria-label="Back to Home"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="flex-1 flex gap-1.5" role="group" aria-label="Language">
                {['English', 'தமிழ்', 'हिन्दी'].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={langIdx === idx}
                    onClick={() => handleLangChange(idx)}
                    className={`flex-1 min-h-[40px] rounded-xl border-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                      langIdx === idx
                        ? 'bg-[#08783E] border-[#08783E] text-white'
                        : 'bg-white border-[#d5dee5] text-[#14222e] hover:bg-[#EAF7EF]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* From / To Fields */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={activeField === 'from'}
                onClick={() => setActiveField('from')}
                className={`text-left px-2.5 py-1.5 rounded-xl border-2 border-l-8 border-l-[#11803c] min-w-0 cursor-pointer ${
                  activeField === 'from'
                    ? 'border-[#08783E] bg-[#EAF7EF]'
                    : 'border-[#d5dee5] bg-white'
                }`}
              >
                <small className="block text-[11px] opacity-75">{WORDS.from[langIdx]}</small>
                <b className="block text-xs sm:text-sm truncate">{shortName(fromId)}</b>
              </button>

              <button
                type="button"
                aria-pressed={activeField === 'to'}
                onClick={() => setActiveField('to')}
                className={`text-left px-2.5 py-1.5 rounded-xl border-2 border-l-8 border-l-[#d62828] min-w-0 cursor-pointer ${
                  activeField === 'to'
                    ? 'border-[#08783E] bg-[#EAF7EF]'
                    : 'border-[#d5dee5] bg-white'
                }`}
              >
                <small className="block text-[11px] opacity-75">{WORDS.to[langIdx]}</small>
                <b className="block text-xs sm:text-sm truncate">{shortName(toId)}</b>
              </button>
            </div>

            {/* Swap / Reset / Voice / Audio */}
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={handleSwap}
                className="flex-1 min-h-[40px] rounded-xl border-2 border-[#d5dee5] bg-white font-bold text-xs sm:text-sm hover:bg-slate-50 cursor-pointer"
              >
                ⇅ {WORDS.swap[langIdx]}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 min-h-[40px] rounded-xl border-2 border-[#d5dee5] bg-white font-bold text-xs sm:text-sm hover:bg-slate-50 cursor-pointer"
              >
                ↺ {WORDS.reset[langIdx]}
              </button>
              <button
                type="button"
                onClick={handleVoice}
                aria-label="Voice destination"
                className={`w-11 min-h-[40px] rounded-xl border-2 flex items-center justify-center cursor-pointer ${
                  isListening
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'bg-[#EAF7EF] border-[#08783E]/30 text-[#08783E]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setAudioMuted((m) => !m)}
                aria-label={audioMuted ? 'Speak directions' : 'Mute directions'}
                className={`w-11 min-h-[40px] rounded-xl border-2 flex items-center justify-center cursor-pointer ${
                  !audioMuted
                    ? 'bg-[#08783E] border-[#08783E] text-white'
                    : 'bg-white border-[#d5dee5] text-slate-600'
                }`}
              >
                {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            {voiceMsg && (
              <div className="text-xs font-medium text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                {voiceMsg}
              </div>
            )}
          </section>

          {/* Quick Place Tiles (3 Columns) */}
          <div className="grid grid-cols-3 gap-1.5">
            {QUICK_TILES.map((tile) => {
              const pressed = tile.id === (activeField === 'to' ? toId : fromId);
              return (
                <button
                  key={tile.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => choosePlace(tile.id)}
                  className={`min-h-[68px] p-1.5 rounded-xl border-2 text-xs font-bold leading-tight break-words cursor-pointer transition ${
                    tile.cls || 'bg-white text-[#14222e]'
                  } ${
                    pressed ? 'border-[#14222e] ring-2 ring-[#14222e]/20' : 'border-[#d5dee5]'
                  }`}
                >
                  <span className="block text-xl leading-tight mb-0.5">{tile.icon}</span>
                  <span>{NAMES[tile.id][langIdx]}</span>
                </button>
              );
            })}
          </div>

          {/* Written Directions */}
          <section className="bg-white rounded-2xl p-3 shadow-xs border border-[#d5dee5]" aria-live="polite">
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              {deptHeading ? (
                <p className="font-bold text-sm text-[#064E2B]">{deptHeading}</p>
              ) : (
                <span />
              )}
              {voices.length > 0 && (
                <select
                  aria-label="Voice"
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="max-w-[160px] rounded-lg border border-[#d5dee5] bg-[#f8fafc] px-2 py-1 text-[11px] font-semibold text-[#14222e] truncate"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <ol className="space-y-1.5">
              {steps.map(([icon, text], idx) => (
                <li key={idx} className="flex items-center gap-2.5 text-sm">
                  <i className="w-8 h-8 rounded-full bg-[#08783E] text-white grid place-items-center not-italic font-bold shrink-0">
                    {icon}
                  </i>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right Column Interactive SVG Route Map */}
        <section className="bg-white rounded-2xl p-2 shadow-xs border border-[#d5dee5] md:sticky md:top-2.5">
          <svg
            ref={svgRef}
            viewBox="110 40 710 740"
            className="w-full h-auto block touch-pan-y select-none"
            role="img"
            aria-label="RVSDCH Ground Floor Route Map"
            onPointerMove={(e) => {
              if (dragging) moveHere(...getSvgPoint(e));
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onClick={(e) => {
              if (e.target.closest('.place')) return;
              if (activeField === 'from') {
                setActiveField('to');
                moveHere(...getSvgPoint(e));
              }
            }}
          >
            {/* Walkable Hallways */}
            {edges.map(([u, v], idx) => {
              const [ux, uy] = pos(u);
              const [vx, vy] = pos(v);
              return (
                <path
                  key={`${u}-${v}-${idx}`}
                  d={`M${ux} ${uy}L${vx} ${vy}`}
                  stroke="#d5dee5"
                  strokeWidth="26"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Fountain Landmark */}
            <circle cx="470" cy="620" r="34" fill="#ffffff" stroke="#14222e" strokeWidth="2" />
            <text x="470" y="625" textAnchor="middle" fontSize="13" fontWeight="700" fill="#14222e">
              {WORDS.fount[langIdx]}
            </text>

            {/* Block Labels */}
            <text x="230" y="578" fill="#14222e" fontWeight="700" fontSize="15">
              B {WORDS.block[langIdx]}
            </text>
            <text x="285" y="525" fill="#14222e" fontWeight="700" fontSize="15">
              C {WORDS.block[langIdx]}
            </text>
            <text x="735" y="550" fill="#14222e" fontWeight="700" fontSize="15">
              D {WORDS.block[langIdx]}
            </text>

            {/* Rooms / Places */}
            {Object.entries(PLACES).map(([id, [, , , r, t, c]]) => {
              if (!r) return null;
              const isFrom = id === fromId;
              const isTo = id === toId;
              const fill =
                c === 'g' ? '#c9ced3' : c === 'y' ? '#ffd62e' : c === 'p' ? '#ff9d92' : '#ffffff';
              const stroke = isFrom ? '#11803c' : isTo ? '#d62828' : '#14222e';
              const strokeW = isFrom || isTo ? 7 : 2;
              const lines = NUM[id] ? [NUM[id]] : t[0] === '▲' ? t : NAMES[id][langIdx].split(' ');

              return (
                <g
                  key={id}
                  className="place cursor-pointer"
                  tabIndex={0}
                  role="button"
                  aria-label={shortName(id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    choosePlace(id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      choosePlace(id);
                    }
                  }}
                >
                  <rect
                    x={r[0]}
                    y={r[1]}
                    width={r[2]}
                    height={r[3]}
                    rx="5"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={strokeW}
                  />
                  {lines.map((line, i) => (
                    <text
                      key={i}
                      x={r[0] + r[2] / 2}
                      y={r[1] + r[3] / 2 + (i - (lines.length - 1) / 2) * 17}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="16"
                      fontWeight="700"
                      fill="#111111"
                    >
                      {line}
                    </text>
                  ))}
                </g>
              );
            })}

            {/* Highlighted Walking Route */}
            {fromId !== toId && path.length > 1 && (
              <path
                d={`M${path.map((id) => pos(id).join(' ')).join('L')}`}
                fill="none"
                stroke="#0a62d0"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="14 12"
                className="pointer-events-none"
              />
            )}

            {/* Draggable Start Pin */}
            <g
              onPointerDown={(e) => {
                if (fromId !== 'here') return;
                e.preventDefault();
                setDragging(true);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              className={fromId === 'here' ? 'cursor-grab' : ''}
            >
              <circle cx={fromX} cy={fromY} r="16" fill="#11803c" stroke="#ffffff" strokeWidth="3" />
              <text
                x={fromX}
                y={fromY - 18}
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
                fill="#11803c"
                stroke="#ffffff"
                strokeWidth="5"
                paintOrder="stroke"
              >
                {fromId === 'here' ? NAMES.here[langIdx] : WORDS.from[langIdx]}
              </text>
            </g>

            {/* Destination Pin */}
            {fromId !== toId && (
              <g className="pointer-events-none">
                <circle cx={toX} cy={toY} r="11" fill="#d62828" stroke="#ffffff" strokeWidth="3" />
                <text
                  x={toX}
                  y={toY - 18}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="700"
                  fill="#d62828"
                  stroke="#ffffff"
                  strokeWidth="5"
                  paintOrder="stroke"
                >
                  {WORDS.to[langIdx]}
                </text>
              </g>
            )}
          </svg>
        </section>
      </main>
    </div>
  );
}
