import React from 'react';
import type { IllustrationKey } from '../types/idiom';

interface IdiomIllustrationProps {
  illustration: IllustrationKey;
}

export const IdiomIllustration: React.FC<IdiomIllustrationProps> = ({ illustration }) => {
  const renderArtwork = () => {
    switch (illustration) {
      case 'ice-break':
        return (
          <>
            <polygon points="16,46 32,16 50,46" fill="#DCD7F5" stroke="#252525" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M32 16 L28 30 L35 35 L30 46" fill="none" stroke="#D98268" strokeWidth="2" strokeLinecap="round" />
            <line x1="12" y1="48" x2="52" y2="48" stroke="#252525" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'compass':
        return (
          <>
            <circle cx="32" cy="32" r="19" fill="#F3E6B8" stroke="#252525" strokeWidth="1.8" />
            <polygon points="32,17 37,32 32,47 27,32" fill="#D98268" stroke="#252525" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="32" cy="32" r="2.5" fill="#252525" />
          </>
        );
      case 'lightbulb':
        return (
          <>
            <path d="M24 38 C20 34 19 26 23 20 C27 15 37 15 41 20 C45 26 44 34 40 38 Z" fill="#F3E6B8" stroke="#252525" strokeWidth="1.8" />
            <rect x="27" y="40" width="10" height="6" rx="2" fill="#DCD7F5" stroke="#252525" strokeWidth="1.6" />
            <line x1="32" y1="8" x2="32" y2="12" stroke="#D98268" strokeWidth="2" strokeLinecap="round" />
            <line x1="15" y1="18" x2="18" y2="21" stroke="#D98268" strokeWidth="2" strokeLinecap="round" />
            <line x1="49" y1="18" x2="46" y2="21" stroke="#D98268" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'bridge':
        return (
          <>
            <path d="M12 42 Q32 22 52 42" fill="none" stroke="#D98268" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="18" y1="36" x2="18" y2="46" stroke="#252525" strokeWidth="1.8" />
            <line x1="46" y1="36" x2="46" y2="46" stroke="#252525" strokeWidth="1.8" />
            <line x1="10" y1="46" x2="54" y2="46" stroke="#DCD7F5" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case 'weather-cloud':
        return (
          <>
            <circle cx="40" cy="24" r="8" fill="#F3E6B8" stroke="#D98268" strokeWidth="1.8" />
            <path d="M18 42 H44 C48 42 50 38 48 34 C46 31 42 31 40 32 C38 26 30 25 25 29 C21 29 17 33 17 37 C17 40 17.5 42 18 42 Z" fill="#DCD7F5" stroke="#252525" strokeWidth="1.8" strokeLinejoin="round" />
          </>
        );
      case 'hourglass':
        return (
          <>
            <line x1="20" y1="15" x2="44" y2="15" stroke="#252525" strokeWidth="2" strokeLinecap="round" />
            <line x1="20" y1="49" x2="44" y2="49" stroke="#252525" strokeWidth="2" strokeLinecap="round" />
            <path d="M22 15 L42 15 L32 32 L42 49 L22 49 L32 32 Z" fill="#F3E6B8" stroke="#252525" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M26 45 L38 45 L32 37 Z" fill="#D98268" />
          </>
        );
      case 'puzzle':
        return (
          <>
            <rect x="16" y="18" width="16" height="16" rx="3" fill="#DCD7F5" stroke="#252525" strokeWidth="1.8" />
            <rect x="32" y="30" width="16" height="16" rx="3" fill="#F3E6B8" stroke="#252525" strokeWidth="1.8" />
            <circle cx="32" cy="26" r="4" fill="#D98268" stroke="#252525" strokeWidth="1.5" />
          </>
        );
      case 'flame':
        return (
          <>
            <path d="M32 13 C41 23 46 31 44 39 C42 46 37 50 32 50 C27 50 21 46 20 39 C19 32 24 25 27 22 C27 26 29 28 31 27 C30 21 31 16 32 13 Z" fill="#D98268" stroke="#252525" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M32 30 C36 35 37 40 35 44 C34 46 30 46 29 44 C27 40 29 35 32 30 Z" fill="#F3E6B8" />
          </>
        );
      case 'feather':
        return (
          <>
            <path d="M46 16 C34 16 23 26 19 42 C29 40 42 32 46 16 Z" fill="#DCD7F5" stroke="#252525" strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="16" y1="47" x2="42" y2="20" stroke="#D98268" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'anchor':
        return (
          <>
            <circle cx="32" cy="18" r="4" fill="#F3E6B8" stroke="#252525" strokeWidth="1.8" />
            <line x1="32" y1="22" x2="32" y2="46" stroke="#252525" strokeWidth="2" strokeLinecap="round" />
            <line x1="24" y1="28" x2="40" y2="28" stroke="#252525" strokeWidth="2" strokeLinecap="round" />
            <path d="M18 37 C20 45 26 48 32 48 C38 48 44 45 46 37" fill="none" stroke="#D98268" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'scales':
        return (
          <>
            <line x1="32" y1="15" x2="32" y2="47" stroke="#252525" strokeWidth="2" strokeLinecap="round" />
            <line x1="17" y1="22" x2="47" y2="22" stroke="#252525" strokeWidth="2" strokeLinecap="round" />
            <path d="M13 35 Q17 41 21 35 Z" fill="#F3E6B8" stroke="#252525" strokeWidth="1.5" />
            <path d="M43 35 Q47 41 51 35 Z" fill="#DCD7F5" stroke="#252525" strokeWidth="1.5" />
            <line x1="24" y1="47" x2="40" y2="47" stroke="#D98268" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'mountain':
      default:
        return (
          <>
            <polygon points="12,46 29,18 46,46" fill="#DCD7F5" stroke="#252525" strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="30,46 42,26 53,46" fill="#F3E6B8" stroke="#252525" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="45" cy="17" r="4.5" fill="#D98268" />
          </>
        );
    }
  };

  return (
    <div className="idiom-illustration-box" aria-hidden="true">
      <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
        {renderArtwork()}
      </svg>
    </div>
  );
};
