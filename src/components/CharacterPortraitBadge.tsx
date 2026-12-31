import React, { useEffect, useState } from 'react';
import type { CharacterProfile } from '../game/characterTypes';
import {
  getCharacterSprite,
  onSpritesReady,
  preloadCharacterSprites,
  resolvePlayerSpriteKey,
} from '../game/characterSprites';

interface CharacterPortraitBadgeProps {
  profile: CharacterProfile;
  className?: string;
}

/**
 * Photorealistic close-up painted portrait badge cropped directly from the
 * chroma-keyed character artwork, matching the exact art quality of the game world.
 */
export function CharacterPortraitBadge({
  profile,
  className = 'w-9 h-9 rounded',
}: CharacterPortraitBadgeProps) {
  const spriteKey = resolvePlayerSpriteKey(profile.appearance, profile.id);
  const [url, setUrl] = useState<string>(() => getCharacterSprite(spriteKey)?.portraitDataUrl || '');

  useEffect(() => {
    preloadCharacterSprites();
    const sync = () => {
      const next = getCharacterSprite(spriteKey)?.portraitDataUrl || '';
      if (next) setUrl(next);
    };
    sync();
    return onSpritesReady(sync);
  }, [spriteKey]);

  if (url) {
    return (
      <div
        className={`${className} overflow-hidden shrink-0 bg-[#14171f]`}
        style={{
          boxShadow: 'inset 0 0 0 1px rgba(232, 207, 155, 0.35)',
        }}
      >
        <img
          src={url}
          alt={profile.name}
          className="w-full h-full object-cover object-top"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} overflow-hidden shrink-0 flex items-center justify-center bg-gradient-to-br from-[#2a231b] to-[#0f131b] text-[#e8cf9b] font-display text-xs font-semibold`}
    >
      {(profile.name || '?').slice(0, 1).toUpperCase()}
    </div>
  );
}
