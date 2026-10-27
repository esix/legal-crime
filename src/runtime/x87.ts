// 80-bit extended-precision soft-float emulating the x87 FPU.
//
// Why this exists:
//   The original computes pow(x,2) and the distance expression
//     dist = sqrt(pow(dx,2) + pow(dy,2))
//   entirely on the x87 FPU in 80-bit extended precision (64-bit significand, PC=64,
//   round-to-nearest-even) via a log2/exp algorithm. That algorithm is NOT exact for
//   integer squares: e.g. pow(5,2) = 25 - 2^-58, and after the truncating conversion
//   (crtFtoUint16) the distance 5 comes out as 4. Reproducing this requires emulating each
//   x87 step at 64-bit-significand precision, so an exact `x*x` must not be used instead.
//
// Representation:
//   An X87 value is an immutable instance of class X87 with fields:
//     k : kind  — 0 normal, 1 zero, 2 inf, 3 NaN (X87Kind)
//     s : sign  — 0 (+) or 1 (-)
//     m : BigInt 64-bit significand, in [2^63, 2^64) for normals (explicit integer bit)
//     e : int   unbiased binary exponent
//   The real value of a normal is  (-1)^s * m * 2^(e-63).
//   (1.0 is m = 2^63, e = 0.  sqrt(2) is m = 0xb504f333f9de6484, e = 0.)
//
//   All operations are MODULE-LEVEL exports (not static methods of the class).
//   EVERY value on the x87 register stack is an X87 object; JS doubles are only used for
//   values stored to memory.
//   Construct (loads, all exact):
//     fromDouble(x)  fld qword [m]; also fld dword [m] (pass the f32 value, exactly representable)
//     fromInt32(n)   fild word/dword [m] (sign-extended value), fld1 = fromInt32(1), fldz = fromInt32(0)
//     x87Inf(sign), x87NaN()   the special values (NaN is the default indefinite; NaN payloads are not modelled)
//   Arithmetic (each ONE x87 step, correctly rounded to a 64-bit significand, round-to-nearest-
//   even, i.e. the main-thread control word 0x13BF; all exceptions masked):
//     add(a,b) (fadd), sub(a,b) (fsub; fsubr = sub(b,a)), mul(a,b) (fmul),
//     div(a,b) (fdiv; fdivr = div(b,a); x/0 -> signed inf, 0/0 and inf/inf -> NaN),
//     sqrt(a) (fsqrt), neg(a) (fchs), abs(a) (fabs, exact).
//     fiadd/fisub/fimul/fidiv m -> the op with fromInt32(m).
//   Stores:
//     toDouble(a)   fst/fstp qword: ONE rounding to binary64, incl. denormals and overflow to inf.
//     toFloat32(a)  fst/fstp dword: ONE rounding straight from the 64-bit significand to binary32
//                   (incl. denormals and overflow to inf); returns a JS number holding the
//                   binary32 value. Never write Math.fround(toDouble(a)) (double rounding).
//     a.toInt32Trunc() (crtFtol), a.toUint16Trunc() (crtFtoUint16).
//   Compare:
//     fcomSW(a,b)   fcom/fcomp/fcompp/fucompp/ficomp(ftst = fcomSW(a, fromInt32(0))) + fnstsw ax:
//                   the condition bits of the status word: a > b -> 0, a < b -> 0x100 (C0),
//                   a == b -> 0x4000 (C3), unordered (NaN) -> 0x4500 (C3|C2|C0). C1 = 0.
//                   Other status-word bits (TOP, exception flags) are not modelled; callers test
//                   exactly the mask the original tests (e.g. test ah,0x41 -> (sw & 0x4100) === 0).
//     x87Lt / x87Gt / x87Ge / x87Le / x87Eq / x87LtOrUnordered / x87Unordered(a,b): the common fcomSW tests
//                   (see "FCOM tests" below); prefer them to a hand-written mask.
//   Exponent range: the 15-bit x87 exponent is not clamped (no x87-format overflow/underflow);
//   no game value comes near 2^±16383.
//   pow primitives (used only by pow / crtPowCore in crt.ts):
//     fyl2x(y,x)    = y*log2(x)                (one rounding, as the single fyl2x instruction)
//     exp2m1(a)     = 2^a - 1                  (f2xm1, correctly rounded to 64-bit significand)
//     floorDown(a)  = frndint, RC=down (floor) (integral X87 value)
//     fpremHalf(a)  = { r, q }: r = a fprem 0.5f (0.5 at 0x49fb08), q = low quotient bit (C1)
//     scale2(a,n)   = a * 2^n                  (fscale; exact exponent adjust)
//     SQRT2         = the tbyte 0x49fafe constant (3fff b504f333f9de6484)
//
// Precision note: fyl2x/f2xm1 on real Pentium-class hardware are specified to within 1 ulp,
// not exactly rounded. This module follows the model "each step correctly rounded to a
// 64-bit significand", computed with BigInt fixed-point
// using 192 guard fraction bits. The documented inexact results (pow(5,2)=25-2^-58,
// distance 5->4, 15,20 -> 25-2^-59) come out of this model.

// ---------------------------------------------------------------------------------------------------------------
// The X87 value type
// ---------------------------------------------------------------------------------------------------------------

const B0 = 0n, B1 = 1n;
const BIT64 = 1n << 64n;             // 2^64

const PREC = 192n;                    // guard fraction bits for transcendental fixed-point
const ONE_P = B1 << PREC;             // 1.0 in PREC-bit fixed point
// ln(2) * 2^192, round-to-nearest (computed offline from 2*atanh(1/3)).
const LN2_P = 0xb17217f7d1cf79abc9e3b39803f2f6af40f343267298b62dn;

/** The kind of an X87 value: 0 normal, 1 zero, 2 infinity, 3 NaN. */
export type X87Kind = 0 | 1 | 2 | 3;

/** One x87 register value (80-bit extended precision); see the header for the representation. */
export class X87 {
    declare k: X87Kind;
    declare s: number;
    declare m: bigint;
    declare e: number;
    constructor(k: X87Kind, s: number, m: bigint, e: number) { this.k = k; this.s = s; this.m = m; this.e = e; }

    /** Truncation toward zero to int32 (crtFtol); NaN / inf / |x| >= 2^31 -> 0x80000000 (integer indefinite). */
    toInt32Trunc(): number {
        if (this.k !== 0) return (this.k === 1) ? 0 : (0x80000000 | 0); // zero -> 0, else indefinite
        // magnitude = floor(|value|) = m >> (63 - e) for e < 63; e >= 63 always overflows int32.
        if (this.e >= 63) return 0x80000000 | 0;
        const sh = 63 - this.e;
        const mag = (sh >= 64) ? B0 : (this.m >> BigInt(sh)); // e < -1 -> magnitude 0
        const lim = this.s ? (B1 << 31n) : ((B1 << 31n) - B1);
        if (mag > lim) return 0x80000000 | 0;
        const n = Number(mag);
        return (this.s ? -n : n) | 0;
    }

    /** (uint16)(int16)trunc(x) (crtFtoUint16); NaN / inf / trunc(x) outside [-32768, 32767] -> 0x8000. */
    toUint16Trunc(): number {
        if (this.k !== 0) return (this.k === 1) ? 0 : 0x8000;
        if (this.e >= 15) return 0x8000;          // |value| >= 2^15 overflows int16
        const sh = 63 - this.e;
        const mag = (sh >= 64 || sh < 0) ? B0 : (this.m >> BigInt(sh));
        const lim = this.s ? 0x8000n : 0x7fffn;
        if (mag > lim) return 0x8000;
        let v = Number(mag);
        if (this.s) v = -v;
        return v & 0xffff;
    }
}

// ---------------------------------------------------------------------------------------------------------------
// Loads and stores
// ---------------------------------------------------------------------------------------------------------------

export function x87Inf(sign: number): X87 { return new X87(2, sign & 1, B0, 0); }
export function x87NaN(): X87 { return new X87(3, 0, B0, 0); }

// value = man * 2^exp, man >= 0 BigInt; `sticky` = there are known nonzero bits below bit 0.
// Rounds the significand to 64 bits (round-to-nearest-even) and returns a normal/zero X87.
function fromScaled(sign: number, man: bigint, exp: number, sticky: boolean): X87 {
    sign &= 1;
    if (man === B0) return new X87(1, sign, B0, 0);
    const L = man.toString(2).length;            // bit length
    if (L <= 64) {
        // A sticky remainder below a significand shorter than 64 bits would have to be
        // represented, not rounded: the caller did not supply enough bits. No caller does this
        // (sqrt supplies >= 96 bits, fyl2x/exp2m1/log2 >= 128 for every finite pow input).
        if (sticky) throw new Error('x87 fromScaled: inexact value with a short significand');
        const up = 64 - L;
        man <<= BigInt(up);
        exp -= up;
    } else {
        const drop = BigInt(L - 64);
        const rem = man & ((B1 << drop) - B1);
        let keep = man >> drop;
        exp += (L - 64);
        const half = B1 << (drop - B1);
        if (rem > half || (rem === half && (sticky || (keep & B1) === B1))) keep += B1;
        if (keep >= BIT64) { keep >>= B1; exp += 1; }
        man = keep;
    }
    return new X87(0, sign, man, exp + 63);
}

/** fild: an int32 (or a sign-extended int16), exact. */
export function fromInt32(n: number): X87 {
    n = n | 0;
    if (n === 0) return new X87(1, 0, B0, 0);
    const sign = n < 0 ? 1 : 0;
    const mag = BigInt(Math.abs(n));
    return fromScaled(sign, mag, 0, false);
}

/** fld qword (or fld dword of a binary32 value held in a JS number), exact. */
export function fromDouble(x: number): X87 {
    if (Number.isNaN(x)) return x87NaN();
    if (x === 0) return new X87(1, (1 / x === -Infinity) ? 1 : 0, B0, 0);
    if (x === Infinity) return x87Inf(0);
    if (x === -Infinity) return x87Inf(1);
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, x, true);
    const lo = dv.getUint32(0, true) >>> 0;
    const hi = dv.getUint32(4, true) >>> 0;
    const sign = hi >>> 31;
    const exp11 = (hi >>> 20) & 0x7ff;
    let frac = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo); // 52-bit
    if (exp11 === 0) {
        // subnormal: value = frac * 2^(-1022-52)
        return fromScaled(sign, frac, -1074, false);
    }
    const sig = (B1 << 52n) | frac;                  // 53-bit significand
    const unbiased = exp11 - 1023;
    return fromScaled(sign, sig, unbiased - 52, false);
}

/** fst/fstp qword: rounds once to binary64. */
export function toDouble(a: X87): number {
    if (a.k === 1) return a.s ? -0 : 0;
    if (a.k === 2) return a.s ? -Infinity : Infinity;
    if (a.k === 3) return NaN;
    // fstp qword: round the 64-bit significand ONCE to the double format (RN-even, CW 0x13BF),
    // including gradual underflow to a denormal (underflow is masked in CW 0x13BF).
    const exp0 = a.e - 63;                             // value = a.m * 2^exp0
    // number of low significand bits to drop: 11 for normal doubles; more when the result's
    // ulp would be below 2^-1074 (denormal range: value < 2^-1022 => ulp fixed at 2^-1074).
    let drop = 11;
    if (a.e < -1022) drop = 11 + (-1022 - a.e);        // a.e = floor(log2 |value|)
    let keep, exp;
    if (drop >= 66) { keep = B0; exp = -1074; }        // far below half of the smallest denormal
    else {
        const dropB = BigInt(drop);
        const rem = a.m & ((B1 << dropB) - B1);
        keep = a.m >> dropB;
        exp = exp0 + drop;
        const half = B1 << (dropB - B1);
        if (rem > half || (rem === half && (keep & B1) === B1)) keep += B1;
    }
    if (keep === B0) return a.s ? -0 : 0;
    const dv = new DataView(new ArrayBuffer(8));
    if (drop > 11) {
        // denormal (or rounded up to the smallest normal): value = keep * 2^-1074
        const hiD = (a.s << 31) | Number(keep >> 32n);  // keep < 2^53; keep == 2^52 gives biased exp 1
        dv.setUint32(0, Number(keep & 0xffffffffn) >>> 0, true);
        dv.setUint32(4, hiD >>> 0, true);
        return dv.getFloat64(0, true);
    }
    if (keep >= (B1 << 53n)) { keep >>= B1; exp += 1; }
    // now keep in [2^52, 2^53); IEEE: value = keep * 2^exp = 1.frac * 2^(exp+52)
    const e2 = exp + 52;                               // unbiased double exponent
    const biased = e2 + 1023;
    if (biased >= 0x7ff) return a.s ? -Infinity : Infinity;
    const frac = keep & ((B1 << 52n) - B1);
    const hi = (a.s << 31) | ((biased & 0x7ff) << 20) | Number(frac >> 32n);
    const lo = Number(frac & 0xffffffffn);
    dv.setUint32(0, lo >>> 0, true);
    dv.setUint32(4, hi >>> 0, true);
    return dv.getFloat64(0, true);
}

// fst/fstp dword: round the 64-bit significand ONCE to binary32 (RN-even, CW 0x13BF), including
// gradual underflow to a denormal and overflow to inf (both masked). Never use
// Math.fround(toDouble(a)) instead: it rounds twice. Returns the binary32 value as a JS number.
export function toFloat32(a: X87): number {
    if (a.k === 1) return a.s ? -0 : 0;
    if (a.k === 2) return a.s ? -Infinity : Infinity;
    if (a.k === 3) return NaN;
    const exp0 = a.e - 63;                             // value = a.m * 2^exp0
    // low significand bits to drop: 40 for a normal binary32 (24-bit significand); more when the
    // result's ulp would be below 2^-149 (denormal range: value < 2^-126 => ulp fixed at 2^-149).
    let drop = 40;
    if (a.e < -126) drop = 40 + (-126 - a.e);          // a.e = floor(log2 |value|)
    let keep, exp;
    if (drop >= 66) { keep = B0; exp = -149; }         // below half of the smallest denormal
    else {
        const dropB = BigInt(drop);
        const rem = a.m & ((B1 << dropB) - B1);
        keep = a.m >> dropB;
        exp = exp0 + drop;
        const half = B1 << (dropB - B1);
        if (rem > half || (rem === half && (keep & B1) === B1)) keep += B1;
    }
    if (keep === B0) return a.s ? -0 : 0;
    const dv = new DataView(new ArrayBuffer(4));
    if (drop > 40) {
        // denormal (or rounded up to the smallest normal): value = keep * 2^-149, keep <= 2^23
        dv.setUint32(0, ((a.s << 31) | Number(keep)) >>> 0, true);
        return dv.getFloat32(0, true);
    }
    if (keep >= (B1 << 24n)) { keep >>= B1; exp += 1; }
    // keep in [2^23, 2^24): value = keep * 2^exp = 1.frac * 2^(exp+23)
    const biased = exp + 23 + 127;
    if (biased >= 0xff) return a.s ? -Infinity : Infinity;
    const frac = Number(keep & 0x7fffffn);
    dv.setUint32(0, ((a.s << 31) | (biased << 23) | frac) >>> 0, true);
    return dv.getFloat32(0, true);
}

// ---------------------------------------------------------------------------------------------------------------
// Arithmetic
// ---------------------------------------------------------------------------------------------------------------

/** fchs: flips the sign (exact). */
export function neg(a: X87): X87 {
    if (a.k === 3) return a;
    return new X87(a.k, a.s ^ 1, a.m, a.e);
}

/** fadd: a + b, one rounding. */
export function add(a: X87, b: X87): X87 {
    if (a.k === 3 || b.k === 3) return x87NaN();
    if (a.k === 2 || b.k === 2) {
        if (a.k === 2 && b.k === 2) return (a.s === b.s) ? a : x87NaN();
        return (a.k === 2) ? a : b;
    }
    if (a.k === 1) return (b.k === 1) ? new X87(1, a.s & b.s, B0, 0) : b;
    if (b.k === 1) return a;
    // align to common exponent (exact) then add/sub magnitudes.
    const ea = a.e - 63, eb = b.e - 63;
    const lo = Math.min(ea, eb);
    const ma = a.m << BigInt(ea - lo);
    const mb = b.m << BigInt(eb - lo);
    if (a.s === b.s) {
        return fromScaled(a.s, ma + mb, lo, false);
    }
    // different signs: subtract smaller magnitude from larger
    if (ma === mb) return new X87(1, 0, B0, 0);        // exact cancellation -> +0
    if (ma > mb) return fromScaled(a.s, ma - mb, lo, false);
    return fromScaled(b.s, mb - ma, lo, false);
}

/** fsub: a - b, one rounding (fsubr is sub(b, a)). */
export function sub(a: X87, b: X87): X87 { return add(a, neg(b)); }

/** fmul: a * b, one rounding. */
export function mul(a: X87, b: X87): X87 {
    if (a.k === 3 || b.k === 3) return x87NaN();
    const sign = a.s ^ b.s;
    if (a.k === 2 || b.k === 2) {
        if (a.k === 1 || b.k === 1) return x87NaN();   // inf * 0
        return x87Inf(sign);
    }
    if (a.k === 1 || b.k === 1) return new X87(1, sign, B0, 0);
    const prod = a.m * b.m;                            // up to 128 bits, exact
    const exp = (a.e - 63) + (b.e - 63);
    return fromScaled(sign, prod, exp, false);
}

// fdiv (and fdivr = div(b, a)): a / b correctly rounded to a 64-bit significand (RN-even).
// CW 0x13BF masks every exception, so: x/0 (x finite nonzero) -> inf with sign a.s^b.s (ZE masked),
// 0/0 and inf/inf -> NaN (IE masked, default indefinite), inf/x -> inf, x/inf -> signed zero.
export function div(a: X87, b: X87): X87 {
    if (a.k === 3 || b.k === 3) return x87NaN();
    const sign = a.s ^ b.s;
    if (a.k === 2) return (b.k === 2) ? x87NaN() : x87Inf(sign);
    if (b.k === 2) return new X87(1, sign, B0, 0);
    if (b.k === 1) return (a.k === 1) ? x87NaN() : x87Inf(sign);
    if (a.k === 1) return new X87(1, sign, B0, 0);
    // a.m, b.m in [2^63, 2^64): (a.m << 66) / b.m lies in (2^65, 2^67), i.e. >= 66 bits, so the
    // quotient plus the sticky remainder bit rounds correctly in fromScaled.
    const num = a.m << 66n;
    const q = num / b.m;
    const r = num - q * b.m;
    return fromScaled(sign, q, (a.e - 63) - (b.e - 63) - 66, r !== B0);
}

// fabs: clear the sign bit (exact; also applies to zero / inf).
export function abs(a: X87): X87 {
    if (a.k === 3) return a;
    return new X87(a.k, 0, a.m, a.e);
}

// The condition bits of the FPU status word that the fcom family sets (read with fnstsw ax).
export const FPU_C0 = 0x100;    // a < b (also set when unordered)
export const FPU_C2 = 0x400;    // unordered: a NaN operand
export const FPU_C3 = 0x4000;   // a == b (also set when unordered)

// fcom family + fnstsw ax: condition bits C3/C2/C0. +0 and -0 compare equal.
export function fcomSW(a: X87, b: X87): number {
    if (a.k === 3 || b.k === 3) return FPU_C3 | FPU_C2 | FPU_C0;   // unordered
    const c = cmpX87(a, b);
    return c < 0 ? FPU_C0 : (c === 0 ? FPU_C3 : 0);
}

// ---------------------------------------------------------------------------------------------------------------
// FCOM tests
// ---------------------------------------------------------------------------------------------------------------
// The original compares floats with FCOM and then tests status-word bits: C0 (0x100) = below, C2 (0x400) =
// unordered, C3 (0x4000) = equal. fcomSW gives 0x100 (a < b), 0x4000 (a == b), 0 (a > b) or 0x4500 (unordered,
// a NaN operand). Each helper below is exactly one of the test sequences the code uses.

/** a < b, ordered: `(sw & 0x100) !== 0 && (sw & 0x400) === 0`. */
export function x87Lt(a: X87, b: X87): boolean {
    return fcomSW(a, b) === FPU_C0;
}

/** a > b, ordered: `(sw & 0x4100) === 0`. */
export function x87Gt(a: X87, b: X87): boolean {
    return fcomSW(a, b) === 0;
}

/** a >= b, ordered: `(sw & 0x100) === 0`. */
export function x87Ge(a: X87, b: X87): boolean {
    return (fcomSW(a, b) & FPU_C0) === 0;
}

/** a <= b, ordered: `(sw & 0x4100) !== 0 && (sw & 0x400) === 0`. */
export function x87Le(a: X87, b: X87): boolean {
    const sw = fcomSW(a, b);
    return (sw & (FPU_C3 | FPU_C0)) !== 0 && (sw & FPU_C2) === 0;
}

/** a == b, ordered: `(sw & 0x4000) !== 0 && (sw & 0x400) === 0`. */
export function x87Eq(a: X87, b: X87): boolean {
    return fcomSW(a, b) === FPU_C3;
}

/** a < b or unordered: `(sw & 0x100) !== 0` alone. */
export function x87LtOrUnordered(a: X87, b: X87): boolean {
    return (fcomSW(a, b) & FPU_C0) !== 0;
}

/** Unordered (a NaN operand): `(sw & 0x400) !== 0`. */
export function x87Unordered(a: X87, b: X87): boolean {
    return (fcomSW(a, b) & FPU_C2) !== 0;
}

// signed ordering of two non-NaN X87 values: -1 / 0 / +1.
function cmpX87(a: X87, b: X87): number {
    const za = a.k === 1, zb = b.k === 1;
    if (za && zb) return 0;
    // sign of each value (zero has no sign for ordering)
    const sa = za ? 0 : (a.s ? -1 : 1), sb = zb ? 0 : (b.s ? -1 : 1);
    if (sa !== sb) return sa < sb ? -1 : 1;
    // same nonzero sign: compare magnitudes, then flip for negatives
    const m = cmpMag(a, b);
    return sa < 0 ? -m : m;
}
function cmpMag(a: X87, b: X87): number {                                // both nonzero, non-NaN
    if (a.k === 2 || b.k === 2) return (a.k === 2 && b.k === 2) ? 0 : (a.k === 2 ? 1 : -1);
    if (a.e !== b.e) return a.e < b.e ? -1 : 1;        // normals: m has its top bit set
    return a.m === b.m ? 0 : (a.m < b.m ? -1 : 1);
}

// Integer square root of a nonnegative BigInt (floor). Returns [root, remainder].
function isqrtRem(n: bigint): [bigint, bigint] {
    if (n < 2n) return [n, B0];
    let x = B1 << (BigInt(n.toString(2).length + 1) >> B1);
    for (;;) {
        const y = (x + n / x) >> B1;
        if (y >= x) break;
        x = y;
    }
    while (x * x > n) x -= B1;
    return [x, n - x * x];
}

/** fsqrt: correctly rounded square root; a negative operand gives NaN. */
export function sqrt(a: X87): X87 {
    if (a.k === 3) return a;
    if (a.k === 1) return a;                           // sqrt(+-0) = +-0
    if (a.s) return x87NaN();                          // sqrt(negative)
    if (a.k === 2) return a;                           // sqrt(+inf) = +inf
    let man = a.m, exp = a.e - 63;                      // value = man * 2^exp
    if ((exp & 1) !== 0) { man <<= B1; exp -= 1; }      // make exponent even
    const G = 64;                                       // guard bits
    const [root, rem] = isqrtRem(man << BigInt(2 * G)); // floor(sqrt(man) * 2^G)
    return fromScaled(0, root, (exp >> 1) - G, rem !== B0);
}

// ---------------------------------------------------------------------------------------------------------------
// pow primitives (used by pow / crtPowCore in port/crt.ts)
// ---------------------------------------------------------------------------------------------------------------

// floor to integer (x87 frndint with RC=down). Returns an integral X87 value.
export function floorDown(a: X87): X87 {
    if (a.k !== 0) return a;
    const exp = a.e - 63;
    if (exp >= 0) return a;                            // already integral
    const sh = BigInt(-exp);
    if (-exp >= 64) {
        // |value| < 1: floor is 0 for positive, -1 for negative
        return a.s ? fromInt32(-1) : new X87(1, 0, B0, 0);
    }
    const low = a.m & ((B1 << sh) - B1);
    let intMag = a.m >> sh;                            // floor of magnitude toward zero
    if (a.s && low !== B0) intMag += B1;               // floor of negative rounds down
    if (intMag === B0) return new X87(1, 0, B0, 0);
    return fromScaled(a.s, intMag, 0, false);
}

// fprem of a by 0.5 (the float 0.5 at 0x49fb08). For a in [0,1) this yields r in [0,0.5)
// and q = low bit of the truncated quotient a/0.5 (0 or 1). Exact.
export function fpremHalf(a: X87): { r: X87, q: number } {
    if (a.k === 1) return { r: a, q: 0 };
    // |a| = man * 2^exp, so |a| / 0.5 = man * 2^expH; the quotient is its integer part (truncated toward zero).
    const man = a.m, exp = a.e - 63;
    const expH = exp + 1;
    let q: number;
    let r: X87;
    if (expH >= 0) {
        const qFull = man << BigInt(expH);             // |a| is a multiple of 0.5: the quotient is all of it
        q = Number(qFull & B1);
        r = new X87(1, a.s, B0, 0);                    // remainder 0
    } else {
        const sh = BigInt(-expH);
        const qInt = man >> sh;                        // trunc(|a| / 0.5)
        q = Number(qInt & B1);
        // The low sh bits of man are the fraction of |a| / 0.5; as a value, |a| - qInt * 0.5 = frac * 2^exp.
        const frac = man & ((B1 << sh) - B1);
        r = fromScaled(a.s, frac, exp, false);
    }
    return { r, q };
}

// a * 2^n (fscale), exact exponent adjustment.
export function scale2(a: X87, n: number): X87 {
    if (a.k !== 0) return a;
    return new X87(0, a.s, a.m, a.e + (n | 0));
}

// log2(frac) for a normal a > 0, as a signed fixed-point BigInt scaled by 2^PREC
// (i.e. the return value t means  log2(a) = t * 2^-PREC ). Not rounded to 64 bits.
function log2Fix(a: X87): bigint {
    // value = frac * 2^E with frac = m/2^63 in [1,2), E = a.e. log2 = E + log2(frac).
    const E = a.e;
    // log2(frac) fixed-point with PREC fraction bits via digit-by-digit squaring.
    // x holds frac scaled by 2^PREC, in [2^PREC, 2^(PREC+1)).
    let x = a.m << (PREC - 63n);
    let res = B0;
    for (let i = 0n; i < PREC; i++) {
        x = (x * x) >> PREC;                           // square, keep PREC frac bits
        res <<= B1;
        if (x >= (ONE_P << B1)) { res |= B1; x >>= B1; } // frac^2 >= 2 -> bit 1, halve
    }
    return (BigInt(E) << PREC) + res;                  // signed, * 2^-PREC
}

// fyl2x: y * log2(x), computed in PREC fixed point and rounded ONCE to a 64-bit significand
// (the single x87 fyl2x instruction). x must be a normal value > 0.
export function fyl2x(y: X87, x: X87): X87 {
    if (x.k === 3 || y.k === 3) return x87NaN();
    if (x.k === 1) return y.s ? x87Inf(0) : x87Inf(1); // log2(0) = -inf, * sign(y)
    if (x.s) return x87NaN();
    const lFix = log2Fix(x);                            // log2(x) * 2^PREC, signed
    const yFix = scaleToFixSigned(y);                   // y * 2^PREC, signed BigInt
    const prod = lFix * yFix;                           // * 2^(2*PREC), signed
    const sign = prod < B0 ? 1 : 0;
    const mag = prod < B0 ? -prod : prod;
    // Round the full-width product once (no pre-shift, so fromScaled never needs a sticky bit
    // below a short significand). Exact cases (x a power of two, y with few bits) are exact here.
    return fromScaled(sign, mag, Number(-2n * PREC), false);
}

// 2^a - 1 for a in [0, 0.5), correctly rounded to a 64-bit significand.
// Computed as e^(a*ln2) via a fixed-point Taylor series, then minus 1.
export function exp2m1(a: X87): X87 {
    if (a.k === 1) return new X87(1, 0, B0, 0);        // 2^0 - 1 = 0
    // a (nonneg here) -> fixed point u = a * 2^PREC
    const uFix = scaleToFix(a);                        // a * 2^PREC (BigInt, a assumed in [0,1))
    // t = u * ln2  (fixed * fixed / 2^PREC)
    const tFix = (uFix * LN2_P) >> PREC;               // = a*ln2 * 2^PREC
    // e^t = sum_{k>=0} t^k / k!   in fixed point
    let term = ONE_P;                                  // k=0 term = 1.0
    let acc = ONE_P;
    let k = 1n;
    while (term !== B0) {
        term = (term * tFix) >> PREC;                  // *= t
        term = term / k;                               // /= k
        acc += term;
        k += B1;
        if (k > 200n) break;                           // series converged well before this
    }
    // 2^a - 1 = e^t - 1 ; acc = e^t * 2^PREC
    const m1 = acc - ONE_P;                            // (2^a - 1) * 2^PREC
    if (m1 <= B0) return new X87(1, 0, B0, 0);
    return fromScaled(0, m1, Number(-PREC), false);
}

// helper: a (normal, 0 <= a < 1 expected) as fixed-point BigInt a * 2^PREC.
function scaleToFix(a: X87): bigint {
    if (a.k !== 0) return B0;
    // a = m * 2^(e-63); a*2^PREC = m * 2^(e-63+PREC). shift amount:
    const sh = (a.e - 63) + Number(PREC);
    if (sh >= 0) return a.m << BigInt(sh);
    return a.m >> BigInt(-sh);
}

// signed variant: returns y * 2^PREC as a signed BigInt (used by fyl2x).
function scaleToFixSigned(y: X87): bigint {
    if (y.k !== 0) return B0;
    const sh = (y.e - 63) + Number(PREC);
    const mag = sh >= 0 ? (y.m << BigInt(sh)) : (y.m >> BigInt(-sh));
    return y.s ? -mag : mag;
}

// the tbyte constant sqrt(2) at image 0x49fafe = 3fff b504f333f9de6484.
export const SQRT2 = new X87(0, 0, 0xb504f333f9de6484n, 0);

// =====================================================================================
// Self-check (reference only — commented out; running has no side effects by design).
// =====================================================================================
// import { fromInt32 as I, mul, add, sqrt, toDouble } from './x87.ts';
// // pow(5,2) via the crt.ts crtPowCore pipeline is expected to be 25 - 2^-58 (not exactly 25).
// // distance(0,5): sqrt(0 + pow(5,2)) truncated by crtFtoUint16 gives 4, and dist < 5 is true.
// // A direct exact check of the primitives:
// //   const d = sqrt(add(mul(I(3),I(3)), mul(I(4),I(4))));  // 3-4-5 triangle
// //   toDouble(d)  // ~5.0 (fsqrt(25) here is exact; (0,5) and (15,20) are the inexact cases)
