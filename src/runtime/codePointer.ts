// Code pointers held in game state are JS functions. Where the original keeps one in a game object or global (the
// world's notification callback, the map object factory table), the function is tagged with the original code
// address it stands for. The test harness hashes a tagged function as that address wherever its state digest reaches
// it, so the game state can be compared with the original's: CWorld.notifyCallback (the callbacks of
// port/application/gameSession.ts) is hashed so. The map object factory table's entries (G.mapObjectTagTable) are
// plain objects, which the digest hashes only as "host", so their factories are never compared (runtime/globals.ts).
export function codePointer<F extends Function>(fn: F, address: number): F {
    (fn as F & { codeAddress: number }).codeAddress = address;
    return fn;
}
