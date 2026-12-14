export interface OfflineDraftItem {
  id: string;
  type: 'QUOTE' | 'CLIENT_NOTE' | 'TRADE_REQUEST';
  endpoint: string;
  payload: Record<string, any>;
  createdAt: string;
}

const STORAGE_KEY = 'cuboid_offline_queue_v1';
const DB_NAME = 'cuboid_pwa_db';
const STORE_NAME = 'offline_drafts';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listOfflineDrafts(): Promise<OfflineDraftItem[]> {
  const db = await openDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as OfflineDraftItem[]) ?? []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export async function enqueueOfflineDraft(
  item: Omit<OfflineDraftItem, 'id' | 'createdAt'>
): Promise<OfflineDraftItem> {
  const draft: OfflineDraftItem = {
    ...item,
    id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(draft);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return draft;
  }

  if (typeof window !== 'undefined') {
    const current = await listOfflineDrafts();
    current.unshift(draft);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  }
  return draft;
}

export async function removeOfflineDraft(id: string): Promise<void> {
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return;
  }
  if (typeof window !== 'undefined') {
    const current = await listOfflineDrafts();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(current.filter((item) => item.id !== id))
    );
  }
}

export async function flushOfflineDrafts(): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const drafts = await listOfflineDrafts();
    return { synced: 0, remaining: drafts.length };
  }

  const drafts = await listOfflineDrafts();
  let synced = 0;

  for (const draft of drafts) {
    try {
      const res = await fetch(draft.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft.payload),
      });
      if (res.ok) {
        await removeOfflineDraft(draft.id);
        synced += 1;
      }
    } catch {
      // Stop on network error and retry later
      break;
    }
  }

  const remainingList = await listOfflineDrafts();
  return { synced, remaining: remainingList.length };
}
