// Code pointers held in game state are JS functions. Where the original keeps one in a game object or global (the
// world's notification callback, the map object factory table), the function is tagged with the original code
// address it stands for; the test harness hashes a stored function as that address, so the game state can be
// compared with the original's.
export function codePointer<F extends Function>(fn: F, address: number): F {
    (fn as F & { codeAddress: number }).codeAddress = address;
    return fn;
}
