// COM host objects (DirectDraw, DirectSound). The game calls their methods by vtable slot, like the game's own
// classes: method vtNN is the slot at byte offset 0xNN and forwards to slots[0xNN](object, ...args).
type Slot = (self: any, ...args: any[]) => any;

const prototypes = new WeakMap<object, object>();

export function comObject<T extends object>(slots: Readonly<Record<number, Slot>>, fields: T): T {
    let proto = prototypes.get(slots);
    if (!proto) {
        const p: Record<string, unknown> = {};
        for (const [off, fn] of Object.entries(slots)) {
            p['vt' + Number(off).toString(16)] = function (this: unknown, ...args: unknown[]) { return fn(this, ...args); };
        }
        proto = p;
        prototypes.set(slots, proto);
    }
    return Object.assign(Object.create(proto), fields);
}
