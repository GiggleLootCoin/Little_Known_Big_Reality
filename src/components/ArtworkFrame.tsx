import React, { useState } from 'react';

interface ArtworkFrameProps {
  src: string;
  alt: string;
  variant?: 'portrait' | 'banner' | 'thumbnail';
  className?: string;
  imgClassName?: string;
  scrim?: boolean;
  children?: React.ReactNode;
}

export const ArtworkFrame: React.FC<ArtworkFrameProps> = ({
  src,
  alt,
  variant = 'banner',
  className = '',
  imgClassName = '',
  scrim = false,
  children,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed && !children) {
    return null;
  }

  const defaultObjectPos = variant === 'portrait' ? 'object-cover object-top' : 'object-cover object-center';

  return (
    <div className={`relative overflow-hidden bg-[#0c1119] ${className}`}>
      {!failed && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`w-full h-full ${defaultObjectPos} ${imgClassName}`}
        />
      )}
      {scrim && (
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d14] via-[#090d14]/45 to-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  );
};
