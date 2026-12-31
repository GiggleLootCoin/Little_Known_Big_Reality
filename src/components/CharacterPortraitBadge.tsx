import React from 'react';
import type { CharacterProfile } from '../game/characterTypes';

interface CharacterPortraitBadgeProps {
  profile: CharacterProfile;
  className?: string;
}

/**
 * Crisp live-rendered portrait emblem reflecting the character's actual
 * skin tone, hair color/highlight/style, eyes, outfit, and accent palette.
 */
export function CharacterPortraitBadge({
  profile,
  className = 'w-9 h-9 rounded',
}: CharacterPortraitBadgeProps) {
  const a = profile.appearance;
  const bg = profile.portraitTone || a.primaryColor || '#26211c';
  const skin = a.skinTone || '#d6a485';
  const hair = a.hairColor || '#3c2516';
  const hi = a.hairHighlightColor || hair;
  const eye = a.eyeColor || '#4d3624';
  const outfit = a.primaryColor || '#6b1d24';
  const trim = a.accentColor || '#e8cf9b';
  const hs = a.hairStyle;

  const isLong =
    hs === 'very_long_flowing' ||
    hs === 'waist_waves' ||
    hs === 'hip_length_straight' ||
    hs === 'floor_length_fantasy' ||
    hs === 'layered_long' ||
    hs === 'half_up_cascade' ||
    hs === 'loose_curls' ||
    hs === 'regency_curls' ||
    hs === 'flowing_locs' ||
    hs === 'pirate_locks' ||
    hs === 'braided_crown' ||
    hs === 'high_ponytail';

  const isCoily = hs === 'coily_crown';
  const isUpdo = hs === 'regal_updo';

  return (
    <svg
      viewBox="0 0 48 48"
      className={`${className} overflow-hidden shrink-0`}
      aria-hidden="true"
    >
      <rect width="48" height="48" fill={bg} />
      <radialGradient id={`glow-${profile.id}`} cx="50%" cy="32%" r="65%">
        <stop offset="0%" stopColor={trim} stopOpacity="0.32" />
        <stop offset="100%" stopColor="#070a10" stopOpacity="0.6" />
      </radialGradient>
      <rect width="48" height="48" fill={`url(#glow-${profile.id})`} />

      {/* Back hair silhouette */}
      {isLong && (
        <path
          d="M11 20 C9 30, 8 40, 12 48 L36 48 C40 40, 39 30, 37 20 C36 10, 12 10, 11 20 Z"
          fill={hair}
        />
      )}
      {isCoily && (
        <g fill={hair}>
          <circle cx="16" cy="15" r="7" />
          <circle cx="24" cy="12" r="8" />
          <circle cx="32" cy="15" r="7" />
          <circle cx="12" cy="21" r="6" />
          <circle cx="36" cy="21" r="6" />
        </g>
      )}
      {isUpdo && <circle cx="24" cy="8.5" r="5.5" fill={hair} />}

      {/* Shoulders & outfit */}
      <path
        d="M8 48 C9 38, 15 34, 24 34 C33 34, 39 38, 40 48 Z"
        fill={outfit}
      />
      <path d="M20 34 L24 41 L28 34 Z" fill={trim} opacity="0.85" />

      {/* Neck & head */}
      <rect x="20.5" y="28" width="7" height="7" rx="2" fill={skin} />
      <ellipse cx="24" cy="21.5" rx="8.2" ry="9.8" fill={skin} />

      {/* Eyes */}
      <circle cx="21" cy="21.5" r="1.25" fill={eye} />
      <circle cx="27" cy="21.5" r="1.25" fill={eye} />
      <circle cx="21.4" cy="21.1" r="0.38" fill="#ffffff" />
      <circle cx="27.4" cy="21.1" r="0.38" fill="#ffffff" />

      {/* Subtle lips */}
      <path d="M21.8 26.2 Q24 27.6 26.2 26.2" stroke="#8a4b44" strokeWidth="1.2" fill="none" strokeLinecap="round" />

      {/* Facial hair cue */}
      {a.facialHair !== 'none' && (
        <path
          d="M17.2 25.5 C17.6 30.2, 30.4 30.2, 30.8 25.5 C28.5 28.4, 19.5 28.4, 17.2 25.5 Z"
          fill={a.hairRootColor || hair}
          opacity={a.facialHair === 'stubble' ? 0.35 : 0.85}
        />
      )}

      {/* Hair crown / bangs */}
      <path
        d="M15.2 20 C15.2 12.2, 32.8 12.2, 32.8 20 C31 15.8, 26.8 14.5, 24 15.6 C21.2 14.5, 17 15.8, 15.2 20 Z"
        fill={hair}
      />
      {isLong && (
        <path
          d="M14.5 18 Q13.5 29 15.2 38"
          stroke={hi}
          strokeWidth="1.2"
          strokeOpacity="0.45"
          fill="none"
          strokeLinecap="round"
        />
      )}

      {/* Optional hat cue */}
      {a.hatStyle === 'tricorn' && (
        <path d="M10 15 Q24 8 38 15 L34 11 Q24 7 14 11 Z" fill="#231914" stroke={trim} strokeWidth="0.6" />
      )}
      {a.hatStyle === 'explorer' && (
        <>
          <ellipse cx="24" cy="14" rx="13" ry="2.2" fill="#3a281d" />
          <path d="M17 13.5 L18.5 8 L29.5 8 L31 13.5 Z" fill="#3a281d" />
        </>
      )}
      {a.hatStyle === 'tophat' && (
        <>
          <ellipse cx="24" cy="14" rx="11" ry="1.9" fill="#1e222b" />
          <rect x="17.5" y="4.5" width="13" height="9.5" rx="1" fill="#1e222b" />
          <rect x="17.5" y="11.5" width="13" height="1.6" fill={trim} />
        </>
      )}
      {a.hatStyle === 'circlet' && (
        <path d="M16 15.5 Q24 13.5 32 15.5" stroke={trim} strokeWidth="1.4" fill="none" />
      )}
    </svg>
  );
}
