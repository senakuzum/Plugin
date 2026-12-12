import idiomsData from '../data/idioms.json';
import type { Idiom } from '../types/idiom';
import { loadCachedRemoteIdioms, saveCachedRemoteIdioms } from './storage';

const bundledIdioms = idiomsData as Idiom[];

/**
 * Merges bundled idioms with any remotely synced idioms cached locally.
 * Remote entries override bundled ones with the same id so content fixes
 * or new TOEFL/IELTS packs can ship without an extension store update.
 */
export function mergeIdiomCatalog(remoteIdioms: Idiom[]): Idiom[] {
  if (remoteIdioms.length === 0) return bundledIdioms;
  const map = new Map<string, Idiom>();
  for (const item of bundledIdioms) {
    map.set(item.id, item);
  }
  for (const remote of remoteIdioms) {
    if (remote.id && remote.expression && remote.quiz?.options?.length === 4) {
      map.set(remote.id, remote);
    }
  }
  return Array.from(map.values());
}

export async function getSyncedIdioms(): Promise<Idiom[]> {
  const cached = await loadCachedRemoteIdioms();
  return mergeIdiomCatalog(cached);
}

/**
 * Database / CDN sync hook.
 * When a Supabase / Cloudflare D1 endpoint is configured, fetches fresh
 * idioms and persists them to local storage for instant offline startup.
 */
export async function syncRemoteIdioms(endpointUrl?: string): Promise<{
  idioms: Idiom[];
  syncedFromRemote: boolean;
}> {
  if (!endpointUrl) {
    return { idioms: await getSyncedIdioms(), syncedFromRemote: false };
  }

  try {
    const response = await fetch(endpointUrl, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return { idioms: await getSyncedIdioms(), syncedFromRemote: false };
    }
    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload)) {
      return { idioms: await getSyncedIdioms(), syncedFromRemote: false };
    }
    const valid = payload.filter(
      (item): item is Idiom =>
        Boolean(item) &&
        typeof (item as Idiom).id === 'string' &&
        typeof (item as Idiom).expression === 'string' &&
        Array.isArray((item as Idiom).quiz?.options) &&
        (item as Idiom).quiz.options.length === 4,
    );
    await saveCachedRemoteIdioms(valid);
    return { idioms: mergeIdiomCatalog(valid), syncedFromRemote: true };
  } catch {
    return { idioms: await getSyncedIdioms(), syncedFromRemote: false };
  }
}
