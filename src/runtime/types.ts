// Out-parameter: a pointer to a scalar (stack local or field), as created by ref() / localRef() in mem.js.
export interface Ref<T = any> {
    get(): T;
    set(value: T): void;
}
