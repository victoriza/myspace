/**
 * v0.62 — a small key-value store in IndexedDB (the browser's database: no 5 MB limit like localStorage), for the
 * library kept on the phone. Where IndexedDB isn't there (unit tests, a private window that refuses it), it keeps
 * things in memory for the visit.
 */
const DB = 'balco'
const STORE = 'kv'
const memory = new Map<string, unknown>()
let opening: Promise<IDBDatabase | null> | null = null

function db(): Promise<IDBDatabase | null> {
  if (opening) return opening
  opening = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return opening
}

function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  return db().then(
    (d) =>
      new Promise((resolve) => {
        if (!d) return resolve(undefined)
        try {
          const req = work(d.transaction(STORE, mode).objectStore(STORE))
          req.onsuccess = () => resolve(req.result as T)
          req.onerror = () => resolve(undefined)
        } catch {
          resolve(undefined)
        }
      }),
  )
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  if (!(await db())) return memory.get(key) as T | undefined
  return run<T>('readonly', (s) => s.get(key))
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  if (!(await db())) {
    memory.set(key, value)
    return
  }
  await run('readwrite', (s) => s.put(value, key))
}

export async function kvDelete(key: string): Promise<void> {
  if (!(await db())) {
    memory.delete(key)
    return
  }
  await run('readwrite', (s) => s.delete(key))
}

export async function kvKeys(): Promise<string[]> {
  if (!(await db())) return [...memory.keys()]
  return ((await run<IDBValidKey[]>('readonly', (s) => s.getAllKeys())) ?? []).map(String)
}

/** Tests only. */
export const resetKvMemory = () => memory.clear()
