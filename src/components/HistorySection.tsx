import { useState } from 'react';
import {
  Download,
  Play,
  Pause,
  Trash2,
  FileText,
  Search,
  History,
} from 'lucide-react';
import {
  base64ToBlob,
  formatTimecode,
  type GeneratedClipRecord,
} from '../utils/audioStorage';
import { FEMALE_VOICES } from '../data/voices';
import { VOICE_AVATARS } from '../data/voiceAssets';

interface HistorySectionProps {
  clips: GeneratedClipRecord[];
  activeClipId: string | null;
  playingHistoryId: string | null;
  onTogglePlayClip: (clip: GeneratedClipRecord) => void;
  onSelectClipToPlayer: (clip: GeneratedClipRecord) => void;
  onLoadScriptToEditor: (clip: GeneratedClipRecord) => void;
  onDeleteClip: (id: string) => void;
  onClearAll: () => void;
}

export function HistorySection({
  clips,
  activeClipId,
  playingHistoryId,
  onTogglePlayClip,
  onSelectClipToPlayer,
  onLoadScriptToEditor,
  onDeleteClip,
  onClearAll,
}: HistorySectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [voiceFilter, setVoiceFilter] = useState('all');

  const filteredClips = clips.filter((item) => {
    const matchesVoice = voiceFilter === 'all' || item.voiceId === voiceFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.text.toLowerCase().includes(q) ||
      item.voiceName.toLowerCase().includes(q) ||
      item.languageLabel.toLowerCase().includes(q) ||
      item.styleLabel.toLowerCase().includes(q);
    return matchesVoice && matchesSearch;
  });

  const handleDownload = (clip: GeneratedClipRecord) => {
    const blob = base64ToBlob(clip.audioBase64, clip.mimeType);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swarastudio-${clip.voiceName.toLowerCase()}-${clip.languageCode.toLowerCase()}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      id="riwayat"
      className="mt-14 border-t border-slate-200 pt-10"
      aria-labelledby="riwayat-heading"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="riwayat-heading"
            className="font-display text-2xl font-semibold tracking-tight text-slate-900"
          >
            Riwayat Audio Tersimpan
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Rekaman suara yang Anda hasilkan tersimpan otomatis secara lokal di peramban untuk diputar ulang atau diunduh kapan saja.
          </p>
        </div>

        {clips.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Bersihkan Semua</span>
          </button>
        )}
      </div>

      {clips.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari teks naskah, bahasa, atau gaya bicara..."
              aria-label="Cari riwayat audio"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
            role="group"
            aria-label="Filter karakter suara"
          >
            <button
              type="button"
              onClick={() => setVoiceFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                voiceFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({clips.length})
            </button>
            {FEMALE_VOICES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVoiceFilter(v.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  voiceFilter === v.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {clips.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
            <History className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
            Belum ada riwayat audio
          </h3>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Setiap suara yang Anda hasilkan di studio akan muncul di sini lengkap dengan setelan bahasa, karakter wanita, gaya bicara, dan temponya.
          </p>
        </div>
      ) : filteredClips.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <p className="text-sm text-slate-600">
            Tidak ditemukan hasil audio yang cocok dengan filter Anda.
          </p>
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
          {filteredClips.map((clip) => {
            const isPlaying = playingHistoryId === clip.id;
            const isCurrent = activeClipId === clip.id;
            const avatar = VOICE_AVATARS[clip.voiceId];
            const dateLabel = new Intl.DateTimeFormat('id-ID', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            }).format(new Date(clip.createdAt));

            return (
              <div
                key={clip.id}
                className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isCurrent ? 'bg-blue-50/35' : 'hover:bg-slate-50/80'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onTogglePlayClip(clip)}
                    aria-label={isPlaying ? 'Jeda rekaman' : 'Putar rekaman'}
                    className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isPlaying
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                  </button>

                  {avatar && (
                    <img
                      src={avatar}
                      alt={clip.voiceName}
                      referrerPolicy="no-referrer"
                      className="mt-0.5 hidden h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover object-top sm:block"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSelectClipToPlayer(clip)}
                      className="text-left text-sm font-medium text-slate-900 hover:text-blue-700 line-clamp-1"
                    >
                      {clip.text}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {clip.voiceName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{clip.languageLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{clip.styleLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {clip.tempo.toFixed(2)}×
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTimecode(clip.durationSec)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{dateLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => onLoadScriptToEditor(clip)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Gunakan Naskah</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(clip)}
                    aria-label="Unduh file WAV"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteClip(clip.id)}
                    aria-label="Hapus dari riwayat"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
