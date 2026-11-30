import React, { useState } from 'react';
import { Mountain, User } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  variant?: 'landscape' | 'avatar';
  isLogo?: boolean;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  variant = 'landscape',
  isLogo = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F291E] to-[#1D3B2D] text-[#E6E4DC] ${className}`}
      >
        {variant === 'avatar' ? (
          <User className="w-6 h-6 opacity-80" aria-hidden="true" />
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-3 text-center">
            <Mountain className="w-7 h-7 opacity-80" aria-hidden="true" />
            <span className="text-xs font-medium opacity-80 line-clamp-1">{alt}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${isLogo ? 'object-contain bg-[#111815] p-2' : 'object-cover'} ${className}`}
    />
  );
};
