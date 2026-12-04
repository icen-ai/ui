import proofUrl from './assets/cover-proof.pdf?url';
import proofImage from './assets/cover-proof.webp';
import statementUrl from './assets/statement.csv?url';

export const proof = {
  id: 'proof',
  name: 'Field Notes — cover B.pdf',
  type: 'application/pdf',
  url: proofUrl,
  preview: proofImage,
};
export const statement = {
  id: 'statement',
  name: 'contributor-statement.csv',
  type: 'text/csv',
  url: statementUrl,
};
let database;
function openFiles() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('postroom-files', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      database = undefined;
      throw error;
    });
  return database;
}
export async function attach(files) {
  if (!files.length) return [];
  const db = await openFiles();
  const entries = files.map((file) => ({
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    type: file.type,
  }));
  await new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    files.forEach((file, i) => tx.objectStore('files').put(file, entries[i].id));
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
  return entries;
}
export async function fileBlob(file) {
  if (file.url) {
    const response = await fetch(file.url);
    if (!response.ok) throw new Error('File unavailable');
    return response.blob();
  }
  const db = await openFiles();
  return new Promise((resolve, reject) => {
    const req = db.transaction('files').objectStore('files').get(file.id);
    req.onsuccess = () => (req.result ? resolve(req.result) : reject(new Error('File unavailable')));
    req.onerror = () => reject(req.error);
  });
}
export async function removeFiles(ids) {
  if (!ids.length) return;
  const db = await openFiles();
  await new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    ids.forEach((id) => tx.objectStore('files').delete(id));
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
}
