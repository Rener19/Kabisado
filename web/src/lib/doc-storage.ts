/**
 * IndexedDB Persistence for Large Uploaded PDFs (100+ Pages)
 * Falls back cleanly to localStorage / in-memory cache when IndexedDB is unavailable.
 */

import type { StoredStudyDocument } from './pdf-rag';
import {
  clearActiveDocument as clearLocalStorageDoc,
  getActiveDocument as getLocalStorageDoc,
  saveActiveDocument as saveLocalStorageDoc,
} from './study-store';

const DB_NAME = 'kabisado_docs_db';
const DB_VERSION = 1;
const STORE_NAME = 'documents';
const ACTIVE_KEY = 'active';

let memoryDocCache: StoredStudyDocument | null = null;

function openDocsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export function getCachedStoredDocument(): StoredStudyDocument | null {
  return memoryDocCache ?? getLocalStorageDoc();
}

export async function saveStoredDocument(doc: StoredStudyDocument): Promise<void> {
  memoryDocCache = doc;

  try {
    const db = await openDocsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(doc, ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    });
    db.close();
    // Avoid keeping bulky 100+ page chunks in quota-limited localStorage when IndexedDB succeeds
    clearLocalStorageDoc();
  } catch {
    // Fallback for environments without IndexedDB (jsdom / restricted contexts)
    saveLocalStorageDoc(doc);
  }
}

export async function loadStoredDocument(): Promise<StoredStudyDocument | null> {
  if (memoryDocCache) return memoryDocCache;

  try {
    const db = await openDocsDb();
    const doc = await new Promise<StoredStudyDocument | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_KEY);
      req.onsuccess = () => resolve((req.result as StoredStudyDocument | undefined) ?? null);
      req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
    });
    db.close();
    if (doc) {
      memoryDocCache = doc;
      return doc;
    }
  } catch {
    // Fall through to localStorage fallback
  }

  const legacy = getLocalStorageDoc();
  if (legacy) {
    memoryDocCache = legacy;
    return legacy;
  }
  return null;
}

export async function removeStoredDocument(): Promise<void> {
  memoryDocCache = null;
  clearLocalStorageDoc();

  try {
    const db = await openDocsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB delete failed'));
    });
    db.close();
  } catch {
    // Ignore IndexedDB unavailability on cleanup
  }
}
