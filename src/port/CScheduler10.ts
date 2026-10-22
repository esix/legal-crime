// CScheduler10 — vtable 0x477844, size 0x30, base CScheduler (docs/specs/structs/WorldScheduler.md §D, §E).
// Strict port of the 10-minute time-wheel scheduler (6 slots per hour, 0x90 buckets per day).
//
// Representation of the raw buffers (WorldScheduler.md §E; not classes in _layouts.json),
// _conventions.md §12c (a raw `operator new` buffer is never a {}; no call to the sub_46a378 shim):
//   field_0x28           -> page array (E.1), new(0x14): JS Array of 5 page pointers (pointers cannot be
//                           stored in a typed array, so it is an Array; elements 0 = NULL until written).
//   page                 -> (E.2), new(0x5d0): JS Array of 0x174 pointers, value day array or 0 (NULL).
//   day array            -> (E.3b), new(0xb40) + sub_46b8e8: JS Array of 0x90 zeroInit'ed CObList_Sched10
//                           (stride 0x14, §7b new[]). C `idx*0x14 + day` is `day[idx]`,
//                           `idx*0x14 + day + 4` is `day[idx].field_0x4`.
// The host shims sub_46b8e8 / sub_46b7c4 (vector ctor/dtor iterators, crt.js) address element i as `p[i]`.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { i16, lo16s, localRef, u16, ugt } from "../runtime/mem.js";
import { CScheduler, setClass } from "./classes.ts";
import { crtOperatorDelete, crtVecDtor, crtVecCtor, gmtime } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// vtable 0x477844
export class CScheduler10 extends CScheduler {
    // Port of sub_416fc8 — PseudoC-result/sub_416fc8.c; ghidra fcn.00416fc8.c (absent); reko 0x416fc8
    // Slot +0x08: current bucket ->vt[0xc](4, 0).
    getCurrentEvent(): any {
        // 0x416fd2..0x416fdd: ecx = (field_0x10*6 + field_0x2c) * 0x14   (lea eax,[eax+2*eax]; add eax,eax)
        const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
        // 0x416fe0..0x416fe8: ecx += (*(this+0x28))[0][field_0xc]
        const ecx = this.slotPages[0][this.currentDay][idx];
        // 0x416fce/0x416fd0: push 0; push 4;  0x416feb..0x416fed: call [vt+0xc]
        return ecx.seekRecord(4, 0);
    }

    // Port of sub_416ff3 — PseudoC-result/sub_416ff3.c; ghidra fcn.00416ff3.c (absent); reko 0x416ff3
    // Slot +0x0c: pending-event count from the cursor to slot 5 of the cursor hour.
    countPendingEventsInHour(): any {
        let result: any = 0;                                 // 0x416ffe: [ebp-0x14] = 0
        const eax = this.currentSlot;                    // 0x417005
        if (ugt(eax, this.cursorMinute)) {                // 0x417008..0x41700b: cmp eax, [edx+0x24]; jbe (unsigned)
            this.cursorMinute = eax >>> 0;                // 0x41700d
        }
        let bx: any = lo16s(this.cursorMinute);                // 0x417010: mov bx, word [edx+0x24] (WorldScheduler.md overlap +0x24)
        if (bx < 6) {                                   // 0x417014..0x417018: cmp bx, 6; jl (signed)
            do {
                // 0x417036..0x417042: ecx = (*(this+4))[field_0x18][field_0x1c]
                // UNVERIFIED: WorldScheduler.md Open question #2 — this reads the BASE page array field_0x4,
                // whose pages sub_416f10 freed (use-after-free in the original; heap contents not modelled).
                // Unknown: what the freed 0x5d0-byte pages hold at this point. Here they keep the zeros written by
                // sub_416a97 (0x416b03..0x416b0b), so every entry tests 0 and the count is 0; in the original the
                // Symantec heap may hand the same blocks back to the five operator new(0x5d0) calls at 0x416f80
                // (field_0x28 pages), in which case this would read live day arrays. Depends on the CRT heap allocator.
                const ecx_3 = this.pages[this.cursorPage][this.cursorDay];
                if (ecx_3) {                            // 0x417045..0x41704a: test ecx, ecx; je 0x41706f
                    // 0x41704c..0x417063: ecx = (field_0x20*6 + movsx(bx))*0x14 + day + 4
                    const idx = (Math.imul(this.cursorHour, 6) + bx) | 0;
                    // 0x417066: call sub_414d80; 0x41706b: cwde; 0x41706c: add [ebp-0x14], eax
                    result = (result + i16(ecx_3[idx].field_0x4.getCount())) | 0;
                }
                bx = i16(bx + 1);                       // 0x41706f: inc bx
            } while (bx < 6);                           // 0x417071..0x417075: cmp bx, 6; jl
        }
        return result;                                  // 0x41701a: eax = [ebp-0x14]
    }

    // Port of sub_417080 — PseudoC-result/sub_417080.c; ghidra fcn.00417080.c (absent); reko 0x417080
    // Slot +0x10: advance cursor hour (+0x20) / day (+0x1c) / page (+0x18); minute (+0x24) = 0.
    advanceCursorHour(): any {
        this.cursorHour = (this.cursorHour + 1) >>> 0; // 0x417085: inc dword [edx+0x20]
        let result: any = this.cursorHour;                   // 0x417088
        if (ugt(result, 0x17)) {                        // 0x41708b..0x41708e: cmp eax, 0x17; jbe
            result = 0;                                 // 0x417090: xor eax, eax
            this.cursorHour = 0;                        // 0x417092
            this.cursorDay = (this.cursorDay + 1) >>> 0; // 0x417095: inc dword [edx+0x1c]
            if (ugt(this.cursorDay, 0x173)) {          // 0x417098..0x4170a1: cmp ecx, 0x173; jbe
                this.cursorDay = 0;                    // 0x4170a3: mov [edx+0x1c], eax (eax = 0)
                // UNVERIFIED: WorldScheduler.md Open question #3 — field_0x18 is not bounds-checked against 5.
                this.cursorPage = (this.cursorPage + 1) >>> 0; // 0x4170a6: inc dword [edx+0x18]
            }
        }
        this.cursorMinute = 0;                            // 0x4170a9
        return result;                                  // eax at 0x4170b1
    }

    // Port of sub_4170b2 — PseudoC-result/sub_4170b2.c; ghidra fcn.004170b2.c (absent); reko 0x4170b2
    // Slot +0x00: advance (slot +0x2c 0..5, hour +0x10, day +0xc) to the next non-empty bucket of page 0.
    advanceToNextEvent(): any {
        let result: any;
        // 0x4170c1..0x4170c9: ecx = (*(this+0x28))[0][field_0xc]
        const ecx_1 = this.slotPages[0][this.currentDay];
        if (ecx_1) {                                    // 0x4170cc..0x4170d1: test ecx, ecx; je 0x4170f7
            // 0x4170d3..0x4170e6: ecx = (field_0x10*6 + field_0x2c)*0x14 + day + 4
            const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
            result = ecx_1[idx].field_0x4.getCount(); // 0x4170e9
            // UNVERIFIED: sub_414d80 sets only ax; the upper 16 bits of the returned eax are the CList
            // pointer's high half in the original and are not modelled. No caller of slot +0 uses eax.
            if (lo16s(result) !== 0) {                  // 0x4170ee..0x4170f1: test ax, ax; jne 0x4171fb (return)
                return result;
            }
        }
        for (;;) {                                      // loop head 0x417124
            this.currentSlot = (this.currentSlot + 1) >>> 0;     // 0x417127: inc dword [this+0x2c]
            if (ugt(this.currentSlot, 5)) {                     // 0x417129..0x41712e: cmp ecx, 5; jbe 0x4171b8
                this.currentSlot = 0;                           // 0x417134..0x417136
                this.currentHour = (this.currentHour + 1) >>> 0; // 0x41713b: inc dword [this+0x10]
                if (ugt(this.currentHour, 0x17)) {              // 0x41713d..0x417142: cmp edx, 0x17; jbe 0x4171b8
                    // 0x417144..0x417153: cmp dword [(*(this+0x28))[0] + 4*field_0xc], 0; je 0x41717d
                    // UNVERIFIED: after the "Full year" wrap field_0xc exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.slotPages[0][this.currentDay]) {
                        destroyScheduler10DayLists(this.slotPages[0][this.currentDay]);  // 0x417155..0x417165: call sub_4177e0
                        crtOperatorDelete(this.slotPages[0][this.currentDay]);  // 0x41716a..0x417175: operator delete
                    }
                    this.slotPages[0][this.currentDay] = 0;    // 0x41717d..0x417186
                    this.currentHour = 0;                       // 0x41718d..0x417190
                    this.currentDay = (this.currentDay + 1) >>> 0; // 0x417196: inc dword [this+0xc]
                    if (ugt(this.currentDay, 0x173)) {          // 0x417198..0x41719f: cmp eax, 0x173; jbe 0x4171b8
                        this.yearOverflowCount = (this.yearOverflowCount + 1) >>> 0; // 0x4171a1..0x4171a4: inc dword [this+8]
                        appendErrorLog(0x4777b4, 0x1ab);           // 0x4171a6..0x4171b0: push 0x1ab; push 0x4777b4 ("Bang: Full year!")
                    }
                }
            }
            // 0x4171b8..0x4171c8: cmp dword [(*(this+0x28))[0] + 4*field_0xc], 0; je 0x417124
            if (this.slotPages[0][this.currentDay]) {
                // 0x4171ce..0x4171ea: ecx = (field_0x10*6 + field_0x2c)*0x14 + day + 4
                const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
                result = this.slotPages[0][this.currentDay][idx].field_0x4.getCount(); // 0x4171ed
                if (lo16s(result) !== 0) {              // 0x4171f2..0x4171f5: test ax, ax; je 0x417124
                    break;
                }
            }
        }
        return result;                                  // 0x4171fb: eax from sub_414d80
    }

    // Port of sub_417202 — PseudoC-result/sub_417202.c; ghidra fcn.00417202.c (absent); reko 0x417202
    // Slot +0x14: delete the current event of the current bucket, then this->vt[0]().
    removeCurrentEvent(): any {
        // 0x41720d..0x417223: esi = (field_0x10*6 + field_0x2c)*0x14 + (*(this+0x28))[0][field_0xc]
        const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
        const esi_1 = this.slotPages[0][this.currentDay][idx];
        // 0x417209/0x41720b: push 0; push 4;  0x417226..0x41722a: call [vt+8]
        if (esi_1.seek(4, 0)) {           // 0x41722d..0x41722f: test eax, eax; je 0x417238
            esi_1.removeCurrent();                  // 0x417231..0x417235: call [vt+0x18]
        }
        return this.advanceToNextEvent();                  // 0x417238..0x41723c: call [vt+0]
    }

    // Port of sub_417242 — PseudoC-result/sub_417242.c; ghidra fcn.00417242.c (absent); reko 0x417242
    // Slot +0x18 (thiscall, ret 4): remove every event of arg2 from every bucket of every page, then this->vt[0]().
    removeEventsFor(target: any): any {
        let i: any = 0;                                      // 0x41724e: mov word [ebp-0x10], 0
        do {
            let j: any = 0;                                  // 0x417260: mov word [ebp-0xe], 0
            do {
                // 0x417272..0x417288: cmp dword [(*(this+0x28))[movsx i] + 4*movsx j], 0; je 0x4172b0
                if (this.slotPages[i][j]) {
                    let k: any = 0;                          // 0x41728a: xor ebx, ebx
                    do {
                        // 0x417291..0x41729f: ecx = movsx(bx)*0x14 + (*(this+0x28))[i][j]  (re-read every iteration)
                        const ecx = this.slotPages[i][j][k];
                        // 0x41728e: push dword [ebp+8];  0x4172a2..0x4172a4: call [vt+0x14]
                        ecx.removeAll(target);
                        k = i16(k + 1);                 // 0x4172a7: inc bx
                    } while (u16(k) < 0x90);            // 0x4172a9..0x4172ae: cmp bx, 0x90; jb
                }
                j = i16(j + 1);                         // 0x4172b0: inc word [ebp-0xe]
            } while (u16(j) < 0x174);                   // 0x4172b4..0x4172ba: cmp word [ebp-0xe], 0x174; jb
            i = i16(i + 1);                             // 0x4172bc: inc word [ebp-0x10]
        } while (u16(i) < 5);                           // 0x4172c0..0x4172c5: cmp word [ebp-0x10], 5; jb
        return this.advanceToNextEvent();                  // 0x4172c7..0x4172cc: call [vt+0]
    }

    // Port of sub_4172d7 — PseudoC-result/sub_4172d7.c; ghidra fcn.004172d7.c (absent); reko 0x4172d7
    // Slot +0x1c (thiscall, ret 0xc): schedule (target arg2, int16 code arg3, uint32 minute time arg4),
    // stored time rounded down to a multiple of 10.
    scheduleEvent(target: any, code: any, time: any): any {
        let ebx: any = time;                                 // 0x4172e2: ebx = [ebp+0x10]
        // 0x4172e5..0x4172ea: var_10 = ebx * 0x3c (imul, 32-bit)
        const var_10 = localRef(Math.imul(ebx, 0x3c));
        // 0x4172ed..0x4172f1: push &var_10; call sub_46bfbc (CRT gmtime-style; returns struct tm* or 0)
        // Note: unlike sub_416e35 there is no NULL check here (0x4172f6..0x4172f9 dereferences directly).
        const var_18 = gmtime(var_10);
        // 0x4172f9: mov si, word [eax+0x1c] (tm_yday read as word)
        // struct tm = CRT_tm (_layouts_extra.json): +0x1c tm_yday, +0x8 tm_hour, as written by the sub_46bfbc shim
        // (crt.js; crt-library.md §3.6).
        const si = lo16s(var_18.field_0x1c);
        // 0x417300..0x417312: cmp dword [movsx(si)*4 + (*(this+0x28))[0]], 0; jne 0x41734d
        if (!this.slotPages[0][si]) {
            // 0x417314..0x417319: operator new(0xb40) = 0x90 * 0x14 @0x417319, then built by the vector ctor
            // iterator sub_46b8e8: a JS Array of 0x90 CObList_Sched10 elements (§7b; WorldScheduler.md §E.3b).
            // decision X2: new memory is zero-filled, so each element is zeroInit'ed.
            const eax_1 = [];
            for (let n: any = 0; n < 0x90; n++) {
                eax_1[n] = zeroInit({}, 'CObList_Sched10');
            }
            if (eax_1) {                                // 0x417321..0x417326: test eax, eax; je 0x41733f (X9: kept literally)
                // 0x417328..0x417337: push 0; push 0x417840; push 0x90; push 0x14; push eax; call sub_46b8e8 (add esp,0x14)
                crtVecCtor(eax_1, 0x14, 0x90, 0x417840, 0);
            }
            this.slotPages[0][si] = eax_1;             // 0x41733f..0x41734a (NULL is stored too)
        }
        // 0x41734d..0x417356: edx = ebx % 0x3c (div, unsigned)
        // 0x417358..0x41735e: eax = edx / 10 (mov cl,0xa -> ecx = 0xa; div, unsigned)
        const var_14 = (((ebx >>> 0) % 0x3c) / 10) >>> 0;
        // 0x417363..0x417369: edx = ebx % 10 (div, unsigned); sub ebx, edx
        ebx = (ebx - ((ebx >>> 0) % 10)) | 0;
        // 0x41736b..0x41736f: push ebx; lea ecx, [ebp-8]; call sub_402cb0 (CPtr set, returns this)
        const var_8 = zeroInit({}, 'CPtr');             // decision X2: stack-local struct
        const eax_2 = var_8.setValue(ebx);
        // 0x41737c..0x41738a: ecx = (tm.field_0x8*6 + var_14) * 0x14
        const idx = (Math.imul(var_18.field_0x8, 6) + var_14) | 0;
        const ecx = this.slotPages[0][si][idx];        // 0x41738d..0x417395: + (*(this+0x28))[0][movsx si]
        // 0x417374..0x417379: push dword [eax] (CPtr value); push [ebp+0xc] (arg3); push [ebp+8] (arg2)
        // 0x417398..0x41739a: call [vt+0x10]
        return ecx.addEvent(target, code, eax_2.field_0x0);
    }

    // Port of sub_4173a6 — PseudoC-result/sub_4173a6.c; ghidra fcn.004173a6.c (absent); reko 0x4173a6
    // Slot +0x04: this->vt[0]().
    seekFirstEvent(): any {
        return this.advanceToNextEvent();                  // 0x4173ad..0x4173b2: call [vt+0]
    }

    // Port of sub_416f10 — PseudoC-result/sub_416f10.c; ghidra fcn.00416f10.c; reko 0x416f10
    // CScheduler10 ctor (fastcall, ecx = this). Returns this.
    /** Constructor (CScheduler10). */
    initScheduler10(): any {
        this.initScheduler();                   // 0x416f1c..0x416f1f: base ctor (CScheduler)
        setClass(this, CScheduler10);            // 0x416f27: mov dword [eax], 0x477844
        let i: any = 0;                          // 0x416f2d: mov word [ebp-8], 0
        do {
            // 0x416f38..0x416f41: push (*(this+4))[movsx i]; call sub_46af0c (operator delete)
            // UNVERIFIED: WorldScheduler.md Open question #2 — field_0x4 is left pointing at the freed pages
            // (decision X7: the pointer stays as it is); sub_416ff3 still reads them.
            crtOperatorDelete(this.pages[i]);
            i = i16(i + 1);                 // 0x416f46: inc word [ebp-8]
        } while (u16(i) < 5);               // 0x416f4d..0x416f52: cmp word [ebp-8], 5; jb
        this.currentSlot = 0;                // 0x416f57
        // 0x416f5e..0x416f6b: operator new(0x14) @0x416f60: raw buffer of 5 page pointers (§12c), see the file header.
        // Its entries are all written by the loop below before any read.
        this.slotPages = new Array(5).fill(0);
        i = 0;                              // 0x416f6d: mov word [ebp-8], 0
        do {
            // 0x416f7b..0x416f80: operator new(0x5d0) @0x416f80: raw buffer of 0x174 pointers (§12c), see the file header
            const eax = new Array(0x174).fill(0);
            this.slotPages[i] = eax;       // 0x416f85..0x416f91
            let j: any = 0;                      // 0x416f94: xor ebx, ebx
            do {
                this.slotPages[i][j] = 0;  // 0x416f9b..0x416fa3
                j = i16(j + 1);             // 0x416faa: inc bx
            } while (u16(j) < 0x174);       // 0x416fac..0x416fb1: cmp bx, 0x174; jb
            i = i16(i + 1);                 // 0x416fb3: inc word [ebp-8]
        } while (u16(i) < 5);               // 0x416fb7..0x416fbc: cmp word [ebp-8], 5; jb
        return this;                        // 0x416fbe
    }
}

// Port of sub_4177e0 — PseudoC-result/sub_4177e0.c; ghidra fcn.004177e0.c; reko 0x4177e0
// Destroy an E.3b day array: vector dtor iterator over 0x90 CObList_Sched10 (dtor sub_417810).
/** Destroys the 0x90 per-slot event lists of the coarse scheduler. */
export function destroyScheduler10DayLists(dayLists: any) {
    // 0x4177e7..0x4177f6: push 0x417810; push 0x90; push 0x14; push [ebp-4]; call sub_46b7c4
    return crtVecDtor(dayLists, 0x14, 0x90, 0x417810);
}
