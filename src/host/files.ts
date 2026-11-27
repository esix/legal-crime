// The game directory: an in-memory file store filled from assets/ at startup. The files the game writes
// (Capone.config, lc.err, LCData.bin) are also kept in IndexedDB and laid over the store at the next start.
//
// Keys are paths relative to the game directory with '\' separators, in their on-disk case. Lookup is
// case-insensitive with '/' == '\', like the Windows file system. Game pictures and sounds are not in this store:
// see pictures.ts and audio.ts. Port code reads and writes files through port/gameFiles.ts.
//
// So in the browser a file saved in an earlier session replaces the asset of the same name: Capone.config (the
// volumes, the highest episode reached, ...) and lc.err, which grows by a line at every start at least ("Couldn't
// open registry key ...": the host registry has no video directory, registry.ts) and is never truncated. LCData.bin
// (the licence numbers) is not an asset: a saved one is added to the store. The replays have no IndexedDB and always
// start from assets/. To get back to the assets, delete the IndexedDB database "capone-files" (in the browser's
// developer tools, or by clearing the site's data) and reload the page; this also removes the saved licence numbers.
import { H } from "./state.ts";
import { ASSET_MANIFEST } from "./asset_manifest.ts";

const files: Record<string, Uint8Array> = {};                                      // store key -> file bytes
H.files = files;

/** The case-insensitive comparison form of a path: '\' separators, lower case. */
function normName(name: string): string {
    return name.replace(/\//g, "\\").toLowerCase();
}

/** The store key of an existing file, or '' when there is none. */
function fileKey(name: string): string {
    const n = normName(name);
    for (const k of Object.keys(files)) if (normName(k) === n) return k;
    return "";
}

/**
 * The bytes of a file, or null when it does not exist.
 *
 * The array belongs to the store: do not modify it.
 */
export function readFile(name: string): Uint8Array | null {
    const k = fileKey(name);
    return k === "" ? null : files[k];
}

/** Creates or replaces a file (an existing file keeps its key) and saves it in IndexedDB. */
export function writeFile(name: string, bytes: Uint8Array): void {
    const k = fileKey(name);
    const key = k !== "" ? k : name;
    files[key] = bytes;
    persistFile(key);
}

/**
 * Case-insensitive '*' / '?' match of a file name against a pattern.
 *
 * Divergence: the Win32 8.3 short-name matching (e.g. "*.map" also matching "x.mapx" via "X~1.MAP") and the
 * DOS wildcard quirks are not emulated; no file in assets/ is affected.
 */
function wildMatch(pat: string, name: string): boolean {
    const p = pat.toLowerCase(), s = name.toLowerCase();
    let pi = 0, si = 0, starP = -1, starS = 0;
    while (si < s.length) {
        if (pi < p.length && (p[pi] === "?" || p[pi] === s[si])) { pi++; si++; }
        else if (pi < p.length && p[pi] === "*") { starP = pi++; starS = si; }
        else if (starP >= 0) { pi = starP + 1; si = ++starS; }
        else return false;
    }
    while (pi < p.length && p[pi] === "*") pi++;
    return pi === p.length;
}

/**
 * Names compared after upper-casing, by code unit: the order of an NTFS directory listing.
 *
 * Divergence: the exact NTFS upcase-table collation for characters beyond ASCII is not reproduced (all asset names
 * are ASCII).
 */
function ntfsCompare(a: string, b: string): number {
    const x = a.toUpperCase(), y = b.toUpperCase();
    return x < y ? -1 : (x > y ? 1 : 0);
}

/**
 * The names (without directory, in their on-disk case) of the files in a directory that match a wildcard
 * pattern, in directory listing order.
 *
 * listFiles('Maps', '*.map') is what FindFirstFileA / FindNextFileA gave the original for "Maps\*.map".
 */
export function listFiles(dir: string, pattern: string): string[] {
    const d = normName(dir);
    const names: string[] = [];
    for (const k of Object.keys(files)) {
        const cut = k.lastIndexOf("\\");
        if (normName(cut >= 0 ? k.slice(0, cut) : "") === d && wildMatch(pattern, k.slice(cut + 1))) names.push(k.slice(cut + 1));
    }
    return names.sort(ntfsCompare);
}

// ---------------------------------------------------------------------------------------------------------------
// Persistence (IndexedDB "capone-files", key = store key)
// ---------------------------------------------------------------------------------------------------------------

const IDB_NAME = "capone-files";
const IDB_STORE = "files";
let idb: IDBDatabase | null = null;                                        // IDBDatabase, null when unavailable

function idbOpen(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
        let req: IDBOpenDBRequest;
        try {
            req = indexedDB.open(IDB_NAME, 1);
        } catch (e) {
            // No persistence when IndexedDB is unavailable (private mode / blocked storage).
            console.warn("files: IndexedDB unavailable, writes will not persist", e);
            resolve(null);
            return;
        }
        req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { console.warn("files: IndexedDB open failed, writes will not persist", req.error); resolve(null); };
        req.onblocked = () => { console.warn("files: IndexedDB open blocked, writes will not persist"); resolve(null); };
    });
}

/** Every persisted [key, value] pair (values are Uint8Arrays as persistFile stores them). */
function idbReadAll(db: IDBDatabase): Promise<[string, unknown][]> {
    return new Promise((resolve) => {
        const out: [string, unknown][] = [];
        let tx: IDBTransaction;
        try {
            tx = db.transaction(IDB_STORE, "readonly");
        } catch (e) {
            console.warn("files: IndexedDB read failed", e);
            resolve(out);
            return;
        }
        const req = tx.objectStore(IDB_STORE).openCursor();
        req.onsuccess = () => {
            const c = req.result;
            if (!c) { resolve(out); return; }
            out.push([String(c.key), c.value]);
            c.continue();
        };
        req.onerror = () => { console.warn("files: IndexedDB read failed", req.error); resolve(out); };
    });
}

/** Fire-and-forget: IndexedDB applies transactions on one store in creation order. */
function persistFile(key: string): void {
    if (!idb) return;
    try {
        const tx = idb.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(files[key].slice(), key);
        tx.onerror = () => console.warn("files: IndexedDB write failed for " + key, tx.error);
    } catch (e) {
        console.warn("files: IndexedDB write failed for " + key, e);
    }
}

// ---------------------------------------------------------------------------------------------------------------
// Preload (every asset file is fetched before the game starts)
// ---------------------------------------------------------------------------------------------------------------

const FETCH_PARALLEL = 8;                                                  // concurrent fetches

/**
 * Fetches every manifest file ('assets/<path>', relative to the page) into the store, then lays the persisted
 * files over it (a persisted file replaces the asset of the same name).
 *
 * onProgress(done, total) is optional.
 */
export async function preloadAssets(onProgress?: (done: number, total: number) => void): Promise<void> {
    const total = ASSET_MANIFEST.length;
    let next = 0, done = 0;
    const worker = async () => {
        while (next < total) {
            const path = ASSET_MANIFEST[next++];
            const url = "assets/" + path.split("/").map(encodeURIComponent).join("/");
            const resp = await fetch(url);
            if (!resp.ok) throw new Error("preloadAssets: " + url + " -> HTTP " + resp.status);
            files[path.replace(/\//g, "\\")] = new Uint8Array(await resp.arrayBuffer());
            done++;
            if (onProgress) onProgress(done, total);
        }
    };
    const workers = [];
    for (let i = 0; i < FETCH_PARALLEL; i++) workers.push(worker());
    await Promise.all(workers);

    idb = (typeof indexedDB !== "undefined") ? await idbOpen() : null;
    if (idb) {
        for (const [k, v] of await idbReadAll(idb)) {
            if (!(v instanceof Uint8Array)) continue;
            const existing = fileKey(k);
            files[existing !== "" ? existing : k] = v;
        }
    }
}
