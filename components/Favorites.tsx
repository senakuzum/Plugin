import React, { useMemo, useState } from 'react';
import type { Idiom } from '../types/idiom';

interface FavoritesProps {
  idioms: Idiom[];
  favoriteIds: string[];
  onSelectIdiom: (idiom: Idiom) => void;
  onRemoveFavorite: (id: string) => void;
  onBack: () => void;
}

export const Favorites: React.FC<FavoritesProps> = ({
  idioms,
  favoriteIds,
  onSelectIdiom,
  onRemoveFavorite,
  onBack,
}) => {
  const [query, setQuery] = useState('');

  const savedIdioms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return idioms.filter((item) => {
      if (!favoriteIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.expression.toLowerCase().includes(q) ||
        item.turkishMeaning.toLowerCase().includes(q)
      );
    });
  }, [idioms, favoriteIds, query]);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div className="subview-header">
        <h2 className="subview-title">Favorites ({favoriteIds.length})</h2>
        <button type="button" className="text-link-btn" onClick={onBack}>
          ← Today
        </button>
      </div>

      <input
        type="search"
        className="search-input"
        placeholder="Search saved idioms..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search favorites"
      />

      {savedIdioms.length === 0 ? (
        <div className="journal-card empty-state">
          {favoriteIds.length === 0
            ? 'No saved idioms yet. Tap ★ Favorite on any idiom to keep it in your journal.'
            : 'No saved idioms match your search.'}
        </div>
      ) : (
        <div className="fav-list">
          {savedIdioms.map((item) => (
            <div key={item.id} className="fav-item">
              <div
                className="fav-item-main"
                onClick={() => onSelectIdiom(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectIdiom(item);
                }}
              >
                <div className="fav-item-title">{item.expression}</div>
                <div className="fav-item-sub">{item.turkishMeaning}</div>
              </div>
              <button
                type="button"
                className="icon-trigger"
                onClick={() => onRemoveFavorite(item.id)}
                aria-label={`Remove ${item.expression} from favorites`}
                title="Remove"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
