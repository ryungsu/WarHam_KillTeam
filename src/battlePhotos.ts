export type BattlePhoto = {
  id: string;
  battleId: string;
  tp: number;
  capturedAt: string;
  blob: Blob;
};

const databaseName = 'kt-battle-photos-v1';
const storeName = 'photos';
let database: Promise<IDBDatabase> | null = null;

function openDatabase() {
  if (database) return database;
  database = new Promise<IDBDatabase>((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      const store = db.objectStoreNames.contains(storeName)
        ? request.transaction!.objectStore(storeName)
        : db.createObjectStore(storeName, { keyPath: 'id' });
      if (!store.indexNames.contains('battleId')) store.createIndex('battleId', 'battleId');
      if (!store.indexNames.contains('battleTp')) store.createIndex('battleTp', ['battleId', 'tp']);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Database open failed'));
    request.onblocked = () => reject(new Error('Database upgrade is blocked'));
  }).catch((error) => {
    database = null;
    throw error;
  });
  return database;
}

export async function optimizeBattlePhoto(file: File): Promise<Blob> {
  if (file.size < 800_000 || !file.type.startsWith('image/')) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const compressed = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    return compressed && compressed.size < file.size ? compressed : file;
  } finally {
    bitmap.close();
  }
}

export async function saveBattlePhoto(battleId: string, tp: number, file: File): Promise<BattlePhoto> {
  const record: BattlePhoto = {
    id: crypto.randomUUID(),
    battleId,
    tp,
    capturedAt: new Date().toISOString(),
    blob: await optimizeBattlePhoto(file),
  };
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Photo save failed'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Photo save aborted'));
  });
  return record;
}

export async function listBattlePhotos(battleId: string, tp: number): Promise<BattlePhoto[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).index('battleTp').getAll([battleId, tp]);
    request.onsuccess = () => resolve((request.result as BattlePhoto[]).sort((a, b) => a.capturedAt.localeCompare(b.capturedAt)));
    request.onerror = () => reject(request.error ?? new Error('Photo read failed'));
  });
}

export async function listBattlePhotosForBattle(battleId: string): Promise<BattlePhoto[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).index('battleId').getAll(battleId);
    request.onsuccess = () => resolve((request.result as BattlePhoto[]).sort((a, b) => a.tp - b.tp || a.capturedAt.localeCompare(b.capturedAt)));
    request.onerror = () => reject(request.error ?? new Error('Photo read failed'));
  });
}

export async function countBattlePhotos(battleId: string): Promise<number> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).index('battleId').count(battleId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Photo count failed'));
  });
}

export async function deleteBattlePhoto(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Photo delete failed'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Photo delete aborted'));
  });
}

export async function deleteBattlePhotos(battleId: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.index('battleId').getAllKeys(IDBKeyRange.only(battleId));
    request.onsuccess = () => request.result.forEach((id) => store.delete(id));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Photo cleanup failed'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Photo cleanup aborted'));
  });
}
