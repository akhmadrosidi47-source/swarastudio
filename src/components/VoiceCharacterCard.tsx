import { useState } from 'react';
import { Loader2, Play, Square, Check } from 'lucide-react';
import type { FemaleVoiceCharacter } from '../data/voices';
import { VOICE_AVATARS } from '../data/voiceAssets';

interface VoiceCharacterCardProps {
  voice: FemaleVoiceCharacter;
  isSelected: boolean;
  isPreviewPlaying: boolean;
  isPreviewLoading: boolean;
  onSelect: (voiceId: string) => void;
  onPreview: (voice: FemaleVoiceCharacter) => void;
}

export function VoiceCharacterCard({
  voice,
  isSelected,
  isPreviewPlaying,
  isPreviewLoading,
  onSelect,
  onPreview,
}: VoiceCharacterCardProps) {
  const [imgError, setImgError] = useState(false);
  const avatarSrc = VOICE_AVATARS[voice.id];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(voice.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(voice.id);
        }
      }}
      aria-pressed={isSelected}
      className={`group relative flex items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
        isSelected
          ? 'border-blue-600 bg-blue-50/45 shadow-xs'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
      }`}
    >
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        {avatarSrc && !imgError ? (
          <img
            src={avatarSrc}
            alt={`Potret studio karakter suara ${voice.name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-200 text-base font-semibold text-slate-700 font-display">
            {voice.name.slice(0, 2)}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-semibold text-slate-900 truncate">
              {voice.name}
            </span>
            <span className="text-xs text-slate-500 truncate">
              {voice.role}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSelected && (
              <span
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white"
                aria-label="Karakter dipilih"
              >
                <Check className="h-3 w-3 stroke-[2.5]" />
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreview(voice);
              }}
              disabled={isPreviewLoading}
              aria-label={
                isPreviewPlaying
                  ? `Hentikan pratinjau suara ${voice.name}`
                  : `Dengar pratinjau suara ${voice.name}`
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isPreviewPlaying
                  ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isPreviewLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isPreviewPlaying ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              <span>{isPreviewPlaying ? 'Berhenti' : 'Pratinjau'}</span>
            </button>
          </div>
        </div>

        <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
          {voice.description}
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
          <span>{voice.traits.join(' · ')}</span>
          <span aria-hidden="true">/</span>
          <span className="truncate text-slate-500">{voice.bestFor}</span>
        </div>
      </div>
    </div>
  );
}
