import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Eraser,
  Globe,
  Loader2,
  Mic,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  FEMALE_VOICES,
  LANGUAGES,
  SPEAKING_STYLES,
  TEMPO_PRESETS,
  type FemaleVoiceCharacter,
} from './data/voices';
import {
  analyzeAudioWaveform,
  base64ToBlob,
  clearAllClipRecords,
  deleteClipRecord,
  loadSavedClips,
  saveClipRecord,
  type GeneratedClipRecord,
} from './utils/audioStorage';
import { VoiceCharacterCard } from './components/VoiceCharacterCard';
import { AudioWaveformPlayer } from './components/AudioWaveformPlayer';
import { HistorySection } from './components/HistorySection';

const EXPRESSION_TAGS = [
  { label: 'Napas', tag: ' <breath> ' },
  { label: 'Tawa ringan', tag: ' <laugh> ' },
  { label: 'Terkejut', tag: ' <gasp> ' },
  { label: 'Jeda pendek', tag: '... ' },
];

export default function App() {
  const [selectedLanguageCode, setSelectedLanguageCode] = useState<string>('id-ID');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('alya');
  const [selectedStyleId, setSelectedStyleId] = useState<string>('natural');
  const [tempo, setTempo] = useState<number>(1.0);
  const [customStyle, setCustomStyle] = useState<string>('');
  const [modelMode, setModelMode] = useState<'quality' | 'fast'>('quality');
  const [scriptText, setScriptText] = useState<string>(
    LANGUAGES[0].sampleScript
  );

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeClip, setActiveClip] = useState<GeneratedClipRecord | null>(null);
  const [historyClips, setHistoryClips] = useState<GeneratedClipRecord[]>([]);

  // Voice character card preview state
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewCacheRef = useRef<Map<string, { base64: string; mimeType: string }>>(
    new Map()
  );

  // History list inline playback state
  const [playingHistoryId, setPlayingHistoryId] = useState<string | null>(null);
  const historyAudioRef = useRef<HTMLAudioElement | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const selectedLanguage = useMemo(
    () => LANGUAGES.find((l) => l.code === selectedLanguageCode) || LANGUAGES[0],
    [selectedLanguageCode]
  );

  const selectedVoice = useMemo(
    () => FEMALE_VOICES.find((v) => v.id === selectedVoiceId) || FEMALE_VOICES[0],
    [selectedVoiceId]
  );

  const selectedStyle = useMemo(
    () => SPEAKING_STYLES.find((s) => s.id === selectedStyleId) || SPEAKING_STYLES[0],
    [selectedStyleId]
  );

  useEffect(() => {
    let mounted = true;
    loadSavedClips().then((items) => {
      if (mounted && items.length > 0) {
        setHistoryClips(items);
        setActiveClip((prev) => prev || items[0]);
      }
    });
    return () => {
      mounted = false;
      previewAudioRef.current?.pause();
      historyAudioRef.current?.pause();
    };
  }, []);

  const wordCount = useMemo(() => {
    const trimmed = scriptText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [scriptText]);

  const estimatedDurationSec = useMemo(() => {
    if (!wordCount) return 0;
    const wordsPerSec = 2.4 * tempo;
    return Math.max(1, Math.round(wordCount / wordsPerSec));
  }, [wordCount, tempo]);

  const tempoDescriptor = useMemo(() => {
    if (tempo <= 0.78) return 'Sangat Lambat';
    if (tempo <= 0.94) return 'Santai';
    if (tempo <= 1.06) return 'Normal';
    if (tempo <= 1.22) return 'Cepat';
    return 'Ekspresif';
  }, [tempo]);

  const stopAuxiliaryAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setPreviewPlayingId(null);
    }
    if (historyAudioRef.current) {
      historyAudioRef.current.pause();
      historyAudioRef.current = null;
      setPlayingHistoryId(null);
    }
  };

  const handleLanguageChange = (nextCode: string) => {
    const prevLang = LANGUAGES.find((l) => l.code === selectedLanguageCode);
    const nextLang = LANGUAGES.find((l) => l.code === nextCode);
    setSelectedLanguageCode(nextCode);

    // If the user still has an unmodified default sample script, swap smoothly to the new language sample
    if (nextLang && (!scriptText.trim() || (prevLang && scriptText === prevLang.sampleScript))) {
      setScriptText(nextLang.sampleScript);
    }
  };

  const handleLoadSample = () => {
    setScriptText(selectedLanguage.sampleScript);
    setErrorMessage(null);
    textareaRef.current?.focus();
  };

  const handleInsertExpression = (tag: string) => {
    const el = textareaRef.current;
    if (!el) {
      setScriptText((prev) => `${prev}${tag}`.slice(0, 4000));
      return;
    }
    const start = el.selectionStart ?? scriptText.length;
    const end = el.selectionEnd ?? scriptText.length;
    const nextValue =
      scriptText.slice(0, start) + tag + scriptText.slice(end);
    setScriptText(nextValue.slice(0, 4000));
    requestAnimationFrame(() => {
      el.focus();
      const cursor = Math.min(4000, start + tag.length);
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleGenerateSpeech = async (overrideText?: string) => {
    const textToSpeak = (overrideText ?? scriptText).trim();
    if (!textToSpeak) {
      setErrorMessage('Tuliskan teks naskah terlebih dahulu sebelum menghasilkan suara.');
      textareaRef.current?.focus();
      return;
    }

    stopAuxiliaryAudio();
    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          voiceId: selectedVoice.id,
          languageCode: selectedLanguage.code,
          styleId: selectedStyle.id,
          tempo,
          customStyle,
          modelMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Terjadi kesalahan saat memproses suara.');
      }

      const { durationSec, peaks } = await analyzeAudioWaveform(
        data.audioBase64,
        data.mimeType
      );

      const newClip: GeneratedClipRecord = {
        id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        text: textToSpeak,
        voiceId: selectedVoice.id,
        voiceName: selectedVoice.name,
        languageCode: selectedLanguage.code,
        languageLabel: selectedLanguage.label,
        styleId: selectedStyle.id,
        styleLabel: selectedStyle.label,
        tempo,
        customStyle: customStyle.trim(),
        modelUsed: data.modelUsed,
        durationSec,
        peaks,
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
      };

      setActiveClip(newClip);
      setHistoryClips((prev) => [newClip, ...prev]);
      await saveClipRecord(newClip);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke layanan sintesis suara.';
      setErrorMessage(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewVoice = async (voice: FemaleVoiceCharacter) => {
    // Toggle off if already playing this character
    if (previewPlayingId === voice.id && previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setPreviewPlayingId(null);
      return;
    }

    stopAuxiliaryAudio();
    setErrorMessage(null);

    const previewLangCode =
      voice.sampleLineByLang[selectedLanguageCode] ? selectedLanguageCode : 'id-ID';
    const previewText =
      voice.sampleLineByLang[previewLangCode] || voice.sampleLineByLang['id-ID'];
    const cacheKey = `${voice.id}:${previewLangCode}:${selectedStyle.id}`;

    try {
      let cached = previewCacheRef.current.get(cacheKey);

      if (!cached) {
        setPreviewLoadingId(voice.id);
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: previewText,
            voiceId: voice.id,
            languageCode: previewLangCode,
            styleId: selectedStyle.id,
            tempo: 1.0,
            modelMode: 'fast',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memuat pratinjau suara.');
        }
        cached = {
          base64: data.audioBase64,
          mimeType: data.mimeType || 'audio/wav',
        };
        previewCacheRef.current.set(cacheKey, cached);
      }

      const blob = base64ToBlob(cached.base64, cached.mimeType);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      setPreviewPlayingId(voice.id);

      audio.onended = () => {
        setPreviewPlayingId(null);
        previewAudioRef.current = null;
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPreviewPlayingId(null);
        previewAudioRef.current = null;
        URL.revokeObjectURL(url);
      };

      await audio.play();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memutar pratinjau karakter.';
      setErrorMessage(msg);
      setPreviewPlayingId(null);
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handleToggleHistoryPlay = async (clip: GeneratedClipRecord) => {
    if (playingHistoryId === clip.id && historyAudioRef.current) {
      historyAudioRef.current.pause();
      historyAudioRef.current = null;
      setPlayingHistoryId(null);
      return;
    }

    stopAuxiliaryAudio();
    const blob = base64ToBlob(clip.audioBase64, clip.mimeType);
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.playbackRate = clip.tempo || 1.0;
    audio.preservesPitch = true;
    historyAudioRef.current = audio;
    setPlayingHistoryId(clip.id);

    audio.onended = () => {
      setPlayingHistoryId(null);
      historyAudioRef.current = null;
      URL.revokeObjectURL(url);
    };

    try {
      await audio.play();
    } catch {
      setPlayingHistoryId(null);
    }
  };

  const handleLoadScriptToEditor = (clip: GeneratedClipRecord) => {
    setScriptText(clip.text);
    setSelectedVoiceId(clip.voiceId);
    setSelectedLanguageCode(clip.languageCode);
    setSelectedStyleId(clip.styleId);
    setTempo(clip.tempo);
    setCustomStyle(clip.customStyle);
    setActiveClip(clip);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClip = async (id: string) => {
    if (playingHistoryId === id && historyAudioRef.current) {
      historyAudioRef.current.pause();
      setPlayingHistoryId(null);
    }
    setHistoryClips((prev) => prev.filter((c) => c.id !== id));
    if (activeClip?.id === id) {
      setActiveClip(null);
    }
    await deleteClipRecord(id);
  };

  const handleClearAllHistory = async () => {
    stopAuxiliaryAudio();
    setHistoryClips([]);
    setActiveClip(null);
    await clearAllClipRecords();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5 lg:px-8">
          <a
            href="#studio"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            SwaraStudio
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#studio"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Studio Suara
            </a>
            <a
              href="#karakter"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Karakter Wanita
            </a>
            <a
              href="#gaya-tempo"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Gaya & Tempo
            </a>
            <a
              href="#riwayat"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Riwayat Audio
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              Muat Contoh Naskah
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8 lg:px-8 lg:py-10">
        {/* Focused Editorial Header */}
        <section className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Ubah naskah tertulis menjadi narasi suara wanita yang hidup
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Pilih bahasa, tentukan satu dari lima karakter suara wanita dengan warna vokal khas, lalu atur gaya bicara dan tempo sesuai kebutuhan produksi Anda.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <span>11 Bahasa</span>
            <span aria-hidden="true">·</span>
            <span>5 Karakter Wanita</span>
            <span aria-hidden="true">·</span>
            <span>Format WAV 24kHz</span>
          </div>
        </section>

        {/* Main 2-Column Studio Grid */}
        <section
          id="studio"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start"
        >
          {/* Left Column: Language, Script Editor, Generate CTA & Audio Player */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              {/* Language & Script Utility Bar */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="language-select"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap"
                  >
                    <Globe className="h-4 w-4 text-slate-500" />
                    <span>Bahasa:</span>
                  </label>
                  <select
                    id="language-select"
                    value={selectedLanguageCode}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label} — {lang.nativeLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-slate-500" />
                    <span>Isi Contoh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScriptText('');
                      setErrorMessage(null);
                      textareaRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    <span>Bersihkan</span>
                  </button>
                </div>
              </div>

              {/* Script Textarea */}
              <div className="mt-4">
                <label htmlFor="script-input" className="sr-only">
                  Teks naskah suara
                </label>
                <textarea
                  ref={textareaRef}
                  id="script-input"
                  rows={8}
                  maxLength={4000}
                  dir={selectedLanguage.code === 'ar-SA' ? 'rtl' : 'ltr'}
                  value={scriptText}
                  onChange={(e) => {
                    setScriptText(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Ketik atau tempel naskah yang ingin diubah menjadi suara di sini..."
                  className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 min-h-[210px]"
                />
              </div>

              {/* Vocal Expression Helpers + Counters */}
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500 mr-1">
                    Sisipkan ekspresi:
                  </span>
                  {EXPRESSION_TAGS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleInsertExpression(item.tag)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 font-mono text-xs text-slate-500 tabular-nums shrink-0">
                  <span>{wordCount} kata</span>
                  <span aria-hidden="true">·</span>
                  <span>~{estimatedDurationSec} dtk</span>
                  <span aria-hidden="true">·</span>
                  <span>{scriptText.length}/4000</span>
                </div>
              </div>

              {/* Error Banner */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Active Summary & Primary Generate Bar */}
              <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">
                      {selectedVoice.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedLanguage.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedStyle.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {tempo.toFixed(2)}×
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 w-fit">
                    <button
                      type="button"
                      onClick={() => setModelMode('quality')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        modelMode === 'quality'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Ekspresif Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => setModelMode('fast')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        modelMode === 'fast'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Cepat & Ringan
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleGenerateSpeech()}
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menghasilkan Suara...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span>Hasilkan Suara AI</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Waveform Studio Player */}
            <AudioWaveformPlayer
              clip={activeClip}
              isGenerating={isGenerating}
              onQuickDemo={() => {
                const demoText =
                  scriptText.trim() || selectedLanguage.sampleScript;
                if (!scriptText.trim()) setScriptText(demoText);
                handleGenerateSpeech(demoText);
              }}
            />
          </div>

          {/* Right Column: 5 Female Voice Characters + Speaking Style + Tempo */}
          <div className="lg:col-span-5 space-y-6">
            {/* 5 Female Voice Characters */}
            <div
              id="karakter"
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-slate-100">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    5 Karakter Suara Wanita
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pilih warna vokal atau tekan Pratinjau untuk mendengar contoh langsung.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {FEMALE_VOICES.map((voice) => (
                  <VoiceCharacterCard
                    key={voice.id}
                    voice={voice}
                    isSelected={selectedVoiceId === voice.id}
                    isPreviewPlaying={previewPlayingId === voice.id}
                    isPreviewLoading={previewLoadingId === voice.id}
                    onSelect={(id) => setSelectedVoiceId(id)}
                    onPreview={handlePreviewVoice}
                  />
                ))}
              </div>
            </div>

            {/* Speaking Style & Voice Tempo */}
            <div
              id="gaya-tempo"
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-6"
            >
              {/* Speaking Styles */}
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Gaya Bicara
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tentukan nuansa emosi dan intonasi penyampaian naskah.
                </p>

                <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SPEAKING_STYLES.map((style) => {
                    const active = selectedStyleId === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setSelectedStyleId(style.id)}
                        aria-pressed={active}
                        className={`rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          active
                            ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {style.label}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          {style.shortDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3.5">
                  <label
                    htmlFor="custom-style-input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Arahan Gaya Tambahan (Opsional)
                  </label>
                  <input
                    id="custom-style-input"
                    type="text"
                    maxLength={240}
                    value={customStyle}
                    onChange={(e) => setCustomStyle(e.target.value)}
                    placeholder="Contoh: Berbicara lembut seperti membisikkan rahasia hangat"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              {/* Tempo Suara */}
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Tempo Suara
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Mengatur ritme kecepatan bicara saat suara disintesis.
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-base font-semibold text-blue-700 tabular-nums">
                      {tempo.toFixed(2)}×
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      {tempoDescriptor}
                    </div>
                  </div>
                </div>

                <div
                  className="mt-3.5 grid grid-cols-5 gap-1.5 rounded-lg bg-slate-100 p-1"
                  role="group"
                  aria-label="Preset tempo suara"
                >
                  {TEMPO_PRESETS.map((preset) => {
                    const isMatch = Math.abs(tempo - preset.value) < 0.03;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setTempo(preset.value)}
                        className={`rounded-md py-1.5 text-center transition-colors ${
                          isMatch
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <div className="font-mono text-xs font-semibold tabular-nums">
                          {preset.label}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate px-1">
                          {preset.shortDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <Volume2 className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="range"
                    min={0.7}
                    max={1.4}
                    step={0.05}
                    value={tempo}
                    onChange={(e) => setTempo(Number(e.target.value))}
                    aria-label="Pengatur halus tempo suara"
                    className="studio-slider w-full accent-blue-600 bg-slate-200 rounded-full h-1"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* History Library */}
        <HistorySection
          clips={historyClips}
          activeClipId={activeClip?.id || null}
          playingHistoryId={playingHistoryId}
          onTogglePlayClip={handleToggleHistoryPlay}
          onSelectClipToPlayer={(clip) => {
            stopAuxiliaryAudio();
            setActiveClip(clip);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onLoadScriptToEditor={handleLoadScriptToEditor}
          onDeleteClip={handleDeleteClip}
          onClearAll={handleClearAllHistory}
        />
      </main>

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>SwaraStudio — Studio Sintesis Suara AI Multibahasa</span>
          <span>5 Karakter Suara Wanita · Ekspor Audio WAV 24kHz</span>
        </div>
      </footer>
    </div>
  );
}
