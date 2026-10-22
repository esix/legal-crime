// CScheduler — vtable 0x477808, size 0x28 (docs/specs/structs/WorldScheduler.md §C, §E).
// Strict port of the 1-minute time-wheel scheduler.
//
// Representation of the raw buffers (WorldScheduler.md §E; not classes in _layouts.json):
//   field_0x4            -> page array (E.1): operator new(0x14) raw pointer buffer (§12c) = JS Array of 5
//                           pointers (a typed array cannot hold object pointers), each value a page.
//   page                 -> (E.2): operator new(0x5d0) raw pointer buffer (§12c) = JS Array of 0x174 pointers,
//                           each value a day array or 0.
//   day array            -> (E.3a): operator new(0x7080) + __vec_ctor sub_46b8e8 = JS Array of 0x5a0 zeroInit'ed
//                           CObList_Sched (stride 0x14, §7b). The C address `idx*0x14 + day` is `day[idx]`,
//                           and `idx*0x14 + day + 4` (the bucket's CList) is `day[idx].field_0x4`.
// The CRT shims sub_46b8e8 / sub_46b7c4 (vector ctor/dtor iterators, crt.js) address element i as `p[i]`.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { i16, lo16s, localRef, u16, ugt } from "../runtime/mem.js";
import { setClass } from "./classes.ts";
import { crtOperatorDelete, crtAssert, crtVecDtor, crtVecCtor, gmtime } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// vtable 0x477808
export class CScheduler {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_416b30 — PseudoC-result/sub_416b30.c; ghidra fcn.00416b30.c (absent); reko 0x416b30
    // Slot +0x08: current bucket ->vt[0xc](4, 0) = first event record of the current bucket.
    /** Return the first event record of the current bucket */
    getCurrentEvent(): any {
        // 0x416b3a..0x416b43: ecx = (field_0x10*0x3c + field_0x14) * 0x14
        const idx = (Math.imul(this.field_0x10, 0x3c) + this.field_0x14) | 0;
        // 0x416b46..0x416b4e: ecx += (*(this+4))[0][field_0xc]   (page 0)
        const ecx = this.field_0x4[0][this.field_0xc][idx];
        // 0x416b36/0x416b38: push 0; push 4  -> args (4, 0);  0x416b51..0x416b53: call [vt+0xc]
        return ecx.seekRecord(4, 0);
    }

    // Port of sub_416b60 — PseudoC-result/sub_416b60.c; ghidra fcn.00416b60.c (absent); reko 0x416b60
    // Slot +0x0c: number of pending events from the cursor (+0x18 page, +0x1c day, +0x20 hour,
    // +0x24 minute) to minute 59 of that hour.
    /** Count queued events from the cursor to the end of the cursor hour */
    countPendingEventsInHour(): any {
        let result: any = 0;                                 // 0x416b6b: [ebp-0x14] = 0
        const eax = this.field_0x14;                    // 0x416b72
        if (ugt(eax, this.field_0x24)) {                // 0x416b75..0x416b78: cmp eax, [edx+0x24]; jbe (unsigned)
            this.field_0x24 = eax >>> 0;                // 0x416b7a
        }
        let bx: any = lo16s(this.field_0x24);                // 0x416b7d: mov bx, word [edx+0x24] (WorldScheduler.md overlap +0x24)
        if (bx < 0x3c) {                                // 0x416b81..0x416b85: cmp bx, 0x3c; jl (signed)
            do {
                // 0x416ba3..0x416baf: ecx = (*(this+4))[field_0x18][field_0x1c]  (re-read every iteration)
                const ecx_3 = this.field_0x4[this.field_0x18][this.field_0x1c];
                if (ecx_3) {                            // 0x416bb2..0x416bb7: test ecx, ecx; je
                    // 0x416bb9..0x416bce: ecx = (field_0x20*0x3c + movsx(bx))*0x14 + day + 4
                    const idx = (Math.imul(this.field_0x20, 0x3c) + bx) | 0;
                    // 0x416bd1: call sub_414d80 (CList count, word); 0x416bd6: cwde; 0x416bd7: add [ebp-0x14], eax
                    result = (result + i16(ecx_3[idx].field_0x4.getCount())) | 0;
                }
                bx = i16(bx + 1);                       // 0x416bda: inc bx
            } while (bx < 0x3c);                        // 0x416bdc..0x416be0: cmp bx, 0x3c; jl
        }
        return result;                                  // 0x416b87: eax = [ebp-0x14]
    }

    // Port of sub_416be4 — PseudoC-result/sub_416be4.c; ghidra fcn.00416be4.c (absent); reko 0x416be4
    // Slot +0x10: advance the cursor hour (+0x20), wrapping into day (+0x1c) and page (+0x18); minute (+0x24) = 0.
    /** Step the counting cursor one hour forward, wrapping day/page; reset minute */
    advanceCursorHour(): any {
        this.field_0x20 = (this.field_0x20 + 1) >>> 0; // 0x416be9: inc dword [edx+0x20]
        let result: any = this.field_0x20;                   // 0x416bec: eax = [edx+0x20]
        if (ugt(result, 0x17)) {                        // 0x416bef..0x416bf2: cmp eax, 0x17; jbe
            result = 0;                                 // 0x416bf4: xor eax, eax
            this.field_0x20 = 0;                        // 0x416bf6
            this.field_0x1c = (this.field_0x1c + 1) >>> 0; // 0x416bf9: inc dword [edx+0x1c]
            if (ugt(this.field_0x1c, 0x173)) {          // 0x416bfc..0x416c05: cmp ecx, 0x173; jbe
                this.field_0x1c = 0;                    // 0x416c07: mov [edx+0x1c], eax (eax = 0)
                // UNVERIFIED: WorldScheduler.md Open question #3 — field_0x18 is not bounds-checked against 5.
                this.field_0x18 = (this.field_0x18 + 1) >>> 0; // 0x416c0a: inc dword [edx+0x18]
            }
        }
        this.field_0x24 = 0;                            // 0x416c0d
        return result;                                  // eax at 0x416c15
    }

    // Port of sub_416c16 — PseudoC-result/sub_416c16.c; ghidra fcn.00416c16.c (absent); reko 0x416c16
    // Slot +0x00: advance (minute +0x14, hour +0x10, day +0xc) to the next non-empty bucket of page 0.
    /** Advance day/hour/minute to the next non-empty bucket, freeing finished days */
    advanceToNextEvent(): any {
        let result: any;
        // 0x416c25..0x416c2d: ecx = (*(this+4))[0][field_0xc]
        const ecx_1 = this.field_0x4[0][this.field_0xc];
        if (ecx_1) {                                    // 0x416c30..0x416c35: test ecx, ecx; je 0x416c59
            // 0x416c37..0x416c48: ecx = (field_0x10*0x3c + field_0x14)*0x14 + day + 4
            const idx = (Math.imul(this.field_0x10, 0x3c) + this.field_0x14) | 0;
            result = ecx_1[idx].field_0x4.getCount(); // 0x416c4b
            // UNVERIFIED: sub_414d80 sets only ax; the upper 16 bits of the returned eax are the CList
            // pointer's high half in the original and are not modelled. No caller of slot +0 uses eax.
            if (lo16s(result) !== 0) {                  // 0x416c50..0x416c53: test ax, ax; jne 0x416d5b (return)
                return result;
            }
        }
        for (;;) {                                      // loop head 0x416c86
            this.field_0x14 = (this.field_0x14 + 1) >>> 0;     // 0x416c89: inc dword [eax] (eax = this+0x14)
            if (ugt(this.field_0x14, 0x3b)) {                  // 0x416c8b..0x416c90: cmp ecx, 0x3b; jbe 0x416d1a
                this.field_0x14 = 0;                           // 0x416c96..0x416c98
                this.field_0x10 = (this.field_0x10 + 1) >>> 0; // 0x416c9d: inc dword [this+0x10]
                if (ugt(this.field_0x10, 0x17)) {              // 0x416c9f..0x416ca4: cmp edx, 0x17; jbe 0x416d1a
                    // 0x416ca6..0x416cb5: cmp dword [(*(this+4))[0] + 4*field_0xc], 0; je 0x416cdf
                    // UNVERIFIED: after the "Full year" wrap field_0xc exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.field_0x4[0][this.field_0xc]) {
                        destroySchedulerDayLists(this.field_0x4[0][this.field_0xc]);   // 0x416cb7..0x416cc7: ecx = day array; call sub_417760
                        crtOperatorDelete(this.field_0x4[0][this.field_0xc]);   // 0x416ccc..0x416cd7: push day array; operator delete
                    }
                    this.field_0x4[0][this.field_0xc] = 0;     // 0x416cdf..0x416ce8
                    this.field_0x10 = 0;                       // 0x416cef..0x416cf2
                    this.field_0xc = (this.field_0xc + 1) >>> 0; // 0x416cf8: inc dword [this+0xc]
                    if (ugt(this.field_0xc, 0x173)) {          // 0x416cfa..0x416d01: cmp eax, 0x173; jbe 0x416d1a
                        this.field_0x8 = (this.field_0x8 + 1) >>> 0; // 0x416d03..0x416d06: inc dword [this+8]
                        appendErrorLog(0x4777b4, 0x111);           // 0x416d08..0x416d12: push 0x111; push 0x4777b4 ("Bang: Full year!")
                    }
                }
            }
            // 0x416d1a..0x416d2a: cmp dword [(*(this+4))[0] + 4*field_0xc], 0; je 0x416c86
            if (this.field_0x4[0][this.field_0xc]) {
                // 0x416d30..0x416d4a: ecx = (field_0x10*0x3c + field_0x14)*0x14 + day + 4
                const idx = (Math.imul(this.field_0x10, 0x3c) + this.field_0x14) | 0;
                result = this.field_0x4[0][this.field_0xc][idx].field_0x4.getCount(); // 0x416d4d
                if (lo16s(result) !== 0) {              // 0x416d52..0x416d55: test ax, ax; je 0x416c86
                    break;
                }
            }
        }
        return result;                                  // 0x416d5b: eax from sub_414d80
    }

    // Port of sub_416d62 — PseudoC-result/sub_416d62.c; ghidra fcn.00416d62.c (absent); reko 0x416d62
    // Slot +0x14: delete the current event of the current bucket, then this->vt[0]().
    /** Delete the current bucket's first event, then advance to the next event */
    removeCurrentEvent(): any {
        // 0x416d6d..0x416d81: esi = (field_0x10*0x3c + field_0x14)*0x14 + (*(this+4))[0][field_0xc]
        const idx = (Math.imul(this.field_0x10, 0x3c) + this.field_0x14) | 0;
        const esi_1 = this.field_0x4[0][this.field_0xc][idx];
        // 0x416d69/0x416d6b: push 0; push 4;  0x416d84..0x416d88: call [vt+8]
        if (esi_1.seek(4, 0)) {           // 0x416d8b..0x416d8d: test eax, eax; je 0x416d96
            esi_1.removeCurrent();                  // 0x416d8f..0x416d93: call [vt+0x18]
        }
        return this.advanceToNextEvent();                  // 0x416d96..0x416d9a: call [vt+0]
    }

    // Port of sub_416da0 — PseudoC-result/sub_416da0.c; ghidra fcn.00416da0.c (absent); reko 0x416da0
    // Slot +0x18 (thiscall, ret 4): remove every event of arg2 from every bucket of every page, then this->vt[0]().
    /** Remove all events of target from every bucket, then advance to next event */
    removeEventsFor(target: any): any {
        let i: any = 0;                                      // 0x416dac: mov word [ebp-0x10], 0
        do {
            let j: any = 0;                                  // 0x416dbe: mov word [ebp-0xe], 0
            do {
                // 0x416dd0..0x416de6: cmp dword [(*(this+4))[movsx i] + 4*movsx j], 0; je 0x416e0e
                if (this.field_0x4[i][j]) {
                    let k: any = 0;                          // 0x416de8: xor ebx, ebx (int16 bx)
                    do {
                        // 0x416def..0x416dfd: ecx = movsx(bx)*0x14 + (*(this+4))[i][j]  (re-read every iteration)
                        const ecx = this.field_0x4[i][j][k];
                        // 0x416dec: push dword [ebp+8];  0x416e00..0x416e02: call [vt+0x14]
                        ecx.removeAll(target);
                        k = i16(k + 1);                 // 0x416e05: inc bx
                    } while (u16(k) < 0x5a0);           // 0x416e07..0x416e0c: cmp bx, 0x5a0; jb
                }
                j = i16(j + 1);                         // 0x416e0e: inc word [ebp-0xe]
            } while (u16(j) < 0x174);                   // 0x416e12..0x416e18: cmp word [ebp-0xe], 0x174; jb
            i = i16(i + 1);                             // 0x416e1a: inc word [ebp-0x10]
        } while (u16(i) < 5);                           // 0x416e1e..0x416e23: cmp word [ebp-0x10], 5; jb
        return this.advanceToNextEvent();                  // 0x416e25..0x416e2a: call [vt+0]
    }

    // Port of sub_416e35 — PseudoC-result/sub_416e35.c; ghidra fcn.00416e35.c (absent); reko 0x416e35
    // Slot +0x1c (thiscall, ret 0xc): schedule (target arg2, int16 code arg3, uint32 minute time arg4).
    /** Queue an event (target, code) at the given minute time, creating day storage */
    scheduleEvent(target: any, code: any, time: any): any {
        // 0x416e40..0x416e48: var_10 = arg4 * 0x3c (imul, 32-bit)
        const var_10 = localRef(Math.imul(time, 0x3c));
        // 0x416e4b..0x416e4f: push &var_10; call sub_46bfbc (CRT gmtime-style; returns struct tm* or 0)
        const eax = gmtime(var_10);
        if (!eax) {                                     // 0x416e59..0x416e5b: test edi, edi; jne 0x416e71
            // 0x416e5d..0x416e6c: push 0x149; push 0x4777cf ("World\ITERATOR.CPP"); push 0x4777c5 ("r != NULL")
            crtAssert(0x4777c5, 0x4777cf, 0x149);      // noreturn assert
        }
        // 0x416e71..0x416e79: mov cx, word [edi+0x1c] (tm_yday read as word); [ebp-8] = cx; movsx
        // sub_46bfbc returns a CRT_tm record (_layouts_extra.json): +0x1c tm_yday, +0x8 tm_hour.
        const ecx_2 = lo16s(eax.field_0x1c);
        // 0x416e7c..0x416e85: cmp dword [(*(this+4))[0] + 4*ecx_2], 0; jne 0x416ec1
        if (!this.field_0x4[0][ecx_2]) {
            // operator new(0x7080) @0x416e8c (= 0x5a0 * 0x14): new[] of 0x5a0 CObList_Sched built by the vector-ctor
            // iterator below (WorldScheduler.md §E.3a) -> JS Array of 0x5a0 zeroInit'ed elements (§7b, decision X2).
            const eax_1 = Array.from({ length: 0x5a0 }, () => zeroInit({}, 'CObList_Sched'));
            if (eax_1) {                                // 0x416e94..0x416e99: test eax, eax; je 0x416eb2 (X9: ported literally)
                // 0x416e9b..0x416eaa: push 0; push 0x4177c0; push 0x5a0; push 0x14; push eax; call sub_46b8e8 (add esp,0x14)
                crtVecCtor(eax_1, 0x14, 0x5a0, 0x4177c0, 0);
            }
            this.field_0x4[0][ecx_2] = eax_1;           // 0x416eb2..0x416ebe (NULL is stored too)
        }
        // 0x416ec8..0x416ed1: edx = arg4 % 0x3c (div, unsigned)
        // 0x416ed3..0x416edb: ecx = (edx + tm.field_0x8 * 0x3c) * 0x14
        const idx = (((time >>> 0) % 0x3c) + Math.imul(eax.field_0x8, 0x3c)) | 0;
        const ecx = this.field_0x4[0][ecx_2][idx];      // 0x416ede..0x416ee7: + (*(this+4))[0][ecx_2]
        // 0x416ec1..0x416ec5: push esi (arg4); push [ebp+0xc] (arg3); push [ebp+8] (arg2);  0x416eea..0x416eec: call [vt+0x10]
        return ecx.addEvent(target, code, time);
    }

    // Port of sub_416ef8 — PseudoC-result/sub_416ef8.c; ghidra fcn.00416ef8.c (absent); reko 0x416ef8
    // Slot +0x04: this->vt[0]().
    /** Wrapper calling advanceToNextEvent; used at world init and reset */
    seekFirstEvent(): any {
        return this.advanceToNextEvent();                  // 0x416eff..0x416f04: call [vt+0]
    }

    // Port of sub_416a97 — PseudoC-result/sub_416a97.c; ghidra fcn.00416a97.c; reko 0x416a97
    // CScheduler ctor (fastcall, ecx = this). Returns this.
    /** Constructor (CScheduler). */
    initScheduler(): any {
        setClass(this, CScheduler);            // 0x416aa6: mov dword [eax], 0x477808
        this.field_0x8 = 0;                 // 0x416aae
        this.field_0xc = 0;                 // 0x416ab1
        this.field_0x10 = 0;                // 0x416ab4
        this.field_0x14 = 0;                // 0x416ab7
        this.field_0x18 = 0;                // 0x416aba
        this.field_0x1c = 0;                // 0x416abd
        this.field_0x20 = 0;                // 0x416ac0
        this.field_0x24 = 0;                // 0x416ac3
        // operator new(0x14) @0x416ac8: raw buffer (§12c) of 5 page pointers; 0x416acd..0x416ad3: mov [this+4], eax.
        // No NULL check in the original. Zero-filled (X2); every entry is written by the loop below before any read.
        this.field_0x4 = new Array(5).fill(0);
        let i: any = 0;                          // 0x416ad5: mov word [ebp-8], 0 (int16 counter)
        do {
            // operator new(0x5d0) @0x416ae8: raw buffer (§12c) of 0x174 day-array pointers (no NULL check).
            const eax = new Array(0x174).fill(0);
            this.field_0x4[i] = eax;        // 0x416aed..0x416af9: movsx ecx, word [ebp-8]; [ecx*4 + *(this+4)] = eax
            let j: any = 0;                      // 0x416afc: xor ebx, ebx (int16 counter bx)
            do {
                this.field_0x4[i][j] = 0;   // 0x416b03..0x416b0b: [(*(this+4))[i] + 4*movsx(bx)] = 0
                j = i16(j + 1);             // 0x416b12: inc bx
            } while (u16(j) < 0x174);       // 0x416b14..0x416b19: cmp bx, 0x174; jb
            i = i16(i + 1);                 // 0x416b1b: inc word [ebp-8]
        } while (u16(i) < 5);               // 0x416b1f..0x416b24: cmp word [ebp-8], 5; jb
        return this;                        // 0x416b26
    }

    vt0(...args: any[]): any { return (this as any).advanceToNextEvent(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).seekFirstEvent(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).getCurrentEvent(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).countPendingEventsInHour(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).advanceCursorHour(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeCurrentEvent(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).removeEventsFor(...args); }   // call sites not yet resolved

    vt1c(...args: any[]): any { return (this as any).scheduleEvent(...args); }   // call sites not yet resolved
}

// Port of sub_417760 — PseudoC-result/sub_417760.c; ghidra fcn.00417760.c; reko 0x417760
// Destroy an E.3a day array: vector dtor iterator over 0x5a0 CObList_Sched (dtor sub_417790).
/** Destroys the scheduler's 0x5a0 per-slot event lists. */
export function destroySchedulerDayLists(dayLists: any) {
    // 0x417767..0x417776: push 0x417790; push 0x5a0; push 0x14; push [ebp-4]; call sub_46b7c4
    return crtVecDtor(dayLists, 0x14, 0x5a0, 0x417790);
}
