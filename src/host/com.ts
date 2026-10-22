// COM host objects (DirectDraw, DirectSound). `slots` maps a vtable byte offset to its implementation
// fn(object, ...args); `names` lists the interface's methods in vtable order (SDK headers). Each object gets the
// methods under their camelCase names, plus vtNN aliases (NN = byte offset) for call sites not yet renamed.
type Slot = (self: any, ...args: any[]) => any;

const prototypes = new WeakMap<object, object>();

export function comObject<T extends object>(slots: Readonly<Record<number, Slot>>, names: readonly string[], fields: T): T {
    let proto = prototypes.get(slots);
    if (!proto) {
        const p: Record<string, unknown> = {};
        for (const [off, fn] of Object.entries(slots)) {
            const method = function (this: unknown, ...args: unknown[]) { return fn(this, ...args); };
            const name = names[Number(off) / 4];
            p[name.charAt(0).toLowerCase() + name.slice(1)] = method;
            p['vt' + Number(off).toString(16)] = method;
        }
        proto = p;
        prototypes.set(slots, proto);
    }
    return Object.assign(Object.create(proto), fields);
}
