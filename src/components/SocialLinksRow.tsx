import React from 'react';
import { Globe, MessageCircle } from 'lucide-react';
import type { Host, SocialPlatform } from '../types/cms';
import { getHostSocialLinks } from '../utils/cmsLogic';

interface SocialLinksRowProps {
  host: Host;
  variant?: 'public' | 'cms';
  showLabels?: boolean;
  className?: string;
}

const SocialIcon: React.FC<{ platform: SocialPlatform; className?: string }> = ({
  platform,
  className = 'w-4 h-4',
}) => {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case 'whatsapp':
      return <MessageCircle className={className} aria-hidden="true" />;
    case 'website':
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
};

export const SocialLinksRow: React.FC<SocialLinksRowProps> = ({
  host,
  variant = 'cms',
  showLabels = false,
  className = '',
}) => {
  const links = getHostSocialLinks(host);
  if (links.length === 0) return null;

  if (variant === 'public') {
    return (
      <div
        className={`anf-redes ${className}`}
        aria-label={`Redes sociales de ${host.nombre}`}
      >
        {links.map((item) => (
          <a
            key={item.platform}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label={`${item.label} de ${host.nombre}`}
            title={`${item.label} · ${host.nombre}`}
            className="anf-red"
          >
            <SocialIcon platform={item.platform} className="anf-red-ico" />
            {showLabels && <span>{item.label}</span>}
          </a>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
      aria-label={`Redes sociales de ${host.nombre}`}
    >
      {links.map((item) => (
        <a
          key={item.platform}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`${item.label} de ${host.nombre}`}
          title={`${item.label} · ${host.nombre}`}
          className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors ${
            showLabels
              ? 'px-2.5 py-1.5 text-xs font-semibold border-[#E5E3DC] bg-[#F6F5F1] hover:bg-[#E5E3DC] text-[#0F291E]'
              : 'w-7 h-7 justify-center border-[#E5E3DC] bg-[#F8FAFC] hover:bg-[#0F291E] hover:text-white hover:border-[#0F291E] text-[#475569]'
          }`}
        >
          <SocialIcon platform={item.platform} className="w-3.5 h-3.5" />
          {showLabels && <span>{item.label}</span>}
        </a>
      ))}
    </div>
  );
};
