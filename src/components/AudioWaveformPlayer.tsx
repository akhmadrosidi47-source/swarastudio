import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  AudioLines,
} from 'lucide-react';
import {
  base64ToBlob,
  formatTimecode,
  type GeneratedClipRecord,
} from '../utils/audioStorage';
import { VOICE_AVATARS } from '../data/voiceAssets';

interface AudioWaveformPlayerProps {
  clip: GeneratedClipRecord | null;
  isGenerating: boolean;
  onQuickDemo: () => void;
}

export function AudioWaveformPlayer({
  clip,
  isGenerating,
  onQuickDemo,
}: AudioWaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
    setIsPlaying(false);
    setCurrentTime(0);

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (!clip) {
      setDuration(0);
      return;
    }

    const blob = base64ToBlob(clip.audioBase64, clip.mimeType);
    const url = URL.createObjectURL(blob);
    objectUrlRef.current = url;
    setDuration(clip.durationSec || 0);

    const audio = audioRef.current;
    if (audio) {
      audio.src = url;
      audio.playbackRate = playbackRate;
      audio.preservesPitch = true;
      audio.load();
    }

    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.playbackRate = playbackRate;
      audio.preservesPitch = true;
    }
  }, [playbackRate]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !clip) return;
    if (isPlaying) {
      audio.pause();
    } else {
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleSeekRatio = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const target = clamped * duration;
    audio.currentTime = target;
    setCurrentTime(target);
  };

  const skipSeconds = (delta: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const next = Math.max(0, Math.min(duration, audio.currentTime + delta));
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const handleDownloadWav = () => {
    if (!clip) return;
    const blob = base64ToBlob(clip.audioBase64, clip.mimeType);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeVoice = clip.voiceName.toLowerCase().replace(/[^a-z0-9]/g, '');
    a.href = url;
    a.download = `swarastudio-${safeVoice}-${clip.languageCode.toLowerCase()}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  if (isGenerating) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-100">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-semibold text-white">
              Menyusun sintesis vokal AI
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Menyesuaikan artikulasi bahasa, gaya bicara, dan tempo suara Anda.
            </p>
          </div>
          <div className="font-mono text-xs text-slate-400 tabular-nums">
            WAV 24kHz
          </div>
        </div>
        <div className="mt-6 flex h-16 items-end gap-1" aria-hidden="true">
          {Array.from({ length: 48 }).map((_, idx) => (
            <div
              key={idx}
              className="flex-1 rounded-sm bg-slate-700/70 animate-pulse"
              style={{
                height: `${24 + Math.round(45 * Math.abs(Math.sin(idx * 0.45)))}%`,
                animationDelay: `${(idx % 8) * 90}ms`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (!clip) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <AudioLines className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Pemutar Studio Siap Digunakan
              </h3>
              <p className="mt-1 text-sm text-slate-600 max-w-md">
                Tulis naskah di atas, pilih salah satu dari 5 karakter wanita, lalu klik Hasilkan Suara AI untuk memutar dan mengunduh hasil WAV.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onQuickDemo}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Coba Contoh Cepat</span>
          </button>
        </div>
      </div>
    );
  }

  const avatarSrc = VOICE_AVATARS[clip.voiceId];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-100">
      <audio
        ref={audioRef}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
            {avatarSrc && !avatarError ? (
              <img
                src={avatarSrc}
                alt={`Karakter suara ${clip.voiceName}`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-300">
                {clip.voiceName.slice(0, 2)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-semibold text-white truncate">
                {clip.voiceName}
              </h3>
              <span className="text-xs text-slate-400 truncate">
                {clip.languageLabel}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
              <span>{clip.styleLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Tempo {clip.tempo.toFixed(2)}×
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">WAV 24kHz</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadWav}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unduh WAV</span>
        </button>
      </div>

      {/* Scrubbable Audio Waveform */}
      <div
        className="mt-6 select-none"
        role="slider"
        aria-label="Garis waktu audio"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') skipSeconds(2);
          if (e.key === 'ArrowLeft') skipSeconds(-2);
        }}
      >
        <div
          className="flex h-16 items-end gap-[3px] cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = (e.clientX - rect.left) / rect.width;
            handleSeekRatio(ratio);
          }}
        >
          {clip.peaks.map((peak, idx) => {
            const barRatio = (idx + 0.5) / clip.peaks.length;
            const isPlayed = barRatio <= progressRatio;
            return (
              <div
                key={idx}
                className={`flex-1 rounded-xs transition-colors duration-100 ${
                  isPlayed ? 'bg-blue-500' : 'bg-slate-700 hover:bg-slate-600'
                }`}
                style={{ height: `${Math.max(12, Math.round(peak * 100))}%` }}
              />
            );
          })}
        </div>
      </div>

      {/* Transport & Real-Time Playback Tempo Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => skipSeconds(-5)}
            aria-label="Mundur 5 detik"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Putar Audio</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => skipSeconds(5)}
            aria-label="Maju 5 detik"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <RotateCw className="h-4 w-4" />
          </button>

          <span className="ml-1 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
            {formatTimecode(currentTime)} / {formatTimecode(duration)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 whitespace-nowrap">
            <Volume2 className="h-3.5 w-3.5" />
            <span>Tempo Putar</span>
          </div>
          <input
            type="range"
            min={0.7}
            max={1.5}
            step={0.05}
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            aria-label="Kecepatan pemutaran audio"
            className="studio-slider w-24 accent-blue-500 bg-slate-700 rounded-full h-1"
          />
          <span className="w-11 text-right font-mono text-xs font-medium text-white tabular-nums">
            {playbackRate.toFixed(2)}×
          </span>
        </div>
      </div>
    </div>
  );
}
