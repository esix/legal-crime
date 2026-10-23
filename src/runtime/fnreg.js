// Address -> function registry, used for code pointers stored as numbers
// (callbacks, function-pointer fields, image dispatch tables).
// The registry is filled by initRegistry() in src/port/registry.js at startup.
const FN = new Map();

export function registerFns(entries) {
    for (const [va, fn] of entries) FN.set(va >>> 0, fn);
}

export function fnAt(va) {
    const fn = FN.get(va >>> 0);
    if (!fn) throw new Error('callAddr: no ported function at 0x' + (va >>> 0).toString(16));
    return fn;
}

export function callAddr(va, ...args) {
    return fnAt(va)(...args);
}
