// CCoarseScheduler — vtable 0x477844, size 0x30, base CScheduler (docs/specs/structs/WorldScheduler.md §D, §E).
// Strict port of the 10-minute time-wheel scheduler (6 slots per hour, 0x90 buckets per day).
//
// Representation of the raw buffers (WorldScheduler.md §E; not classes in _layouts.json),
// _conventions.md §12c (a raw `operator new` buffer is never a {}; no call to the sub_46a378 shim):
//   slotPages (+0x28)           -> page array (E.1), new(0x14): JS Array of 5 page pointers (pointers cannot be
//                           stored in a typed array, so it is an Array; elements 0 = NULL until written).
//   page                 -> (E.2), new(0x5d0): JS Array of 0x174 pointers, value day array or 0 (NULL).
//   day array            -> (E.3b), new(0xb40) + sub_46b8e8: JS Array of 0x90 zeroInit'ed CCoarseSchedulerBucket
//                           (stride 0x14, §7b new[]). C `idx*0x14 + day` is `day[idx]`,
//                           `idx*0x14 + day + 4` is `day[idx].pages (+0x4)`.
// The host shims sub_46b8e8 / sub_46b7c4 (vector ctor/dtor iterators, crt.js) address element i as `p[i]`.
// <imports>
import { int16, localRef, ugt, uint16 } from "../runtime/mem.js";
import { CCoarseSchedulerBucket, CPtr, CScheduler, setClass } from "./classes.ts";
import { crtOperatorDelete, crtVecCtor, crtVecDtor, gmtime } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// vtable 0x477844
export class CCoarseScheduler extends CScheduler {
    // Original: sub_416fc8 at 0x416fc8
    // Slot +0x08: current bucket ->vt[0xc](4, 0).
    getCurrentEvent() {
        // lea eax,[eax+2*eax]; add eax,eax
        const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
        const list = this.slotPages[0][this.currentDay][idx];
        return list.seekRecord(4, 0);
    }

    // Original: sub_416ff3 at 0x416ff3
    // Slot +0x0c: pending-event count from the cursor to slot 5 of the cursor hour.
    countPendingEventsInHour() {
        let result = 0;
        const slot = this.currentSlot;
        if (ugt(slot, this.cursorMinute)) {
            this.cursorMinute = slot >>> 0;
        }
        let slotIdx = int16(this.cursorMinute);                // WorldScheduler.md overlap +0x24
        if (slotIdx < 6) {
            do {
                // UNVERIFIED: WorldScheduler.md Open question #2 — this reads the BASE page array pages (+0x4),
                // whose pages sub_416f10 freed (use-after-free in the original; heap contents not modelled).
                // Unknown: what the freed 0x5d0-byte pages hold at this point. Here they keep the zeros written by
                // sub_416a97 (0x416b03..0x416b0b), so every entry tests 0 and the count is 0; in the original the
                // Symantec heap may hand the same blocks back to the five operator new(0x5d0) calls at 0x416f80
                // (slotPages (+0x28) pages), in which case this would read live day arrays. Depends on the CRT heap allocator.
                const dayLists = this.pages[this.cursorPage][this.cursorDay];
                if (dayLists) {
                    const idx = (Math.imul(this.cursorHour, 6) + slotIdx) | 0;
                    result = (result + int16(dayLists[idx].field_0x4.getCount())) | 0;
                }
                slotIdx = int16(slotIdx + 1);
            } while (slotIdx < 6);
        }
        return result;
    }

    // Original: sub_417080 at 0x417080
    // Slot +0x10: advance cursor hour (+0x20) / day (+0x1c) / page (+0x18); minute (+0x24) = 0.
    advanceCursorHour() {
        this.cursorHour = (this.cursorHour + 1) >>> 0;
        let result = this.cursorHour;
        if (ugt(result, 0x17)) {
            result = 0;
            this.cursorHour = 0;
            this.cursorDay = (this.cursorDay + 1) >>> 0;
            if (ugt(this.cursorDay, 0x173)) {
                this.cursorDay = 0;
                // UNVERIFIED: WorldScheduler.md Open question #3 — cursorPage (+0x18) is not bounds-checked against 5.
                this.cursorPage = (this.cursorPage + 1) >>> 0;
            }
        }
        this.cursorMinute = 0;
        return result;                                  // eax at 0x4170b1
    }

    // Original: sub_4170b2 at 0x4170b2
    // Slot +0x00: advance (slot +0x2c 0..5, hour +0x10, day +0xc) to the next non-empty bucket of page 0.
    advanceToNextEvent() {
        let result;
        const dayLists = this.slotPages[0][this.currentDay];
        if (dayLists) {
            const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
            result = dayLists[idx].field_0x4.getCount();
            // UNVERIFIED: sub_414d80 sets only ax; the upper 16 bits of the returned eax are the CList
            // pointer's high half in the original and are not modelled. No caller of slot +0 uses eax.
            if (int16(result) !== 0) {
                return result;
            }
        }
        for (;;) {                                      // loop head 0x417124
            this.currentSlot = (this.currentSlot + 1) >>> 0;
            if (ugt(this.currentSlot, 5)) {
                this.currentSlot = 0;
                this.currentHour = (this.currentHour + 1) >>> 0;
                if (ugt(this.currentHour, 0x17)) {
                    // UNVERIFIED: after the "Full year" wrap currentDay (+0xc) exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.slotPages[0][this.currentDay]) {
                        destroyCoarseSchedulerDayLists(this.slotPages[0][this.currentDay]);
                        crtOperatorDelete(this.slotPages[0][this.currentDay]);  // operator delete
                    }
                    this.slotPages[0][this.currentDay] = 0;
                    this.currentHour = 0;
                    this.currentDay = (this.currentDay + 1) >>> 0;
                    if (ugt(this.currentDay, 0x173)) {
                        this.yearOverflowCount = (this.yearOverflowCount + 1) >>> 0;
                        appendErrorLog(0x4777b4, 0x1ab);           // "Bang: Full year!"
                    }
                }
            }
            if (this.slotPages[0][this.currentDay]) {
                const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
                result = this.slotPages[0][this.currentDay][idx].field_0x4.getCount();
                if (int16(result) !== 0) {
                    break;
                }
            }
        }
        return result;                                  // eax from sub_414d80
    }

    // Original: sub_417202 at 0x417202
    // Slot +0x14: delete the current event of the current bucket, then this->vt[0]().
    removeCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
        const list = this.slotPages[0][this.currentDay][idx];
        if (list.seek(4, 0)) {
            list.removeCurrent();
        }
        return this.advanceToNextEvent();
    }

    // Original: sub_417242 at 0x417242
    // Slot +0x18 (thiscall, ret 4): remove every event of arg2 from every bucket of every page, then this->vt[0]().
    removeEventsFor(target: any) {
        let i = 0;
        do {
            let j = 0;
            do {
                if (this.slotPages[i][j]) {
                    let k = 0;
                    do {
                        // re-read every iteration
                        const list = this.slotPages[i][j][k];
                        list.removeAll(target);
                        k = int16(k + 1);
                    } while (uint16(k) < 0x90);
                }
                j = int16(j + 1);
            } while (uint16(j) < 0x174);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        return this.advanceToNextEvent();
    }

    // Original: sub_4172d7 at 0x4172d7
    // Slot +0x1c (thiscall, ret 0xc): schedule (target arg2, int16 code arg3, uint32 minute time arg4),
    // stored time rounded down to a multiple of 10.
    scheduleEvent(target: any, code: any, time: any) {
        let minutes = time;
        // var_10 = ebx * 0x3c (imul, 32-bit)
        const seconds = localRef(Math.imul(minutes, 0x3c));
        // CRT gmtime-style; returns struct tm* or 0
        // Note: unlike sub_416e35 there is no NULL check here (0x4172f6..0x4172f9 dereferences directly).
        const tm = gmtime(seconds);
        // tm_yday read as word
        // struct tm = CRT_tm: +0x1c tm_yday, +0x8 tm_hour, as written by the sub_46bfbc shim
        // (crt.js; crt-library.md §3.6).
        const dayOfYear = int16(tm.field_0x1c);
        if (!this.slotPages[0][dayOfYear]) {
            // operator new(0xb40) = 0x90 * 0x14 @0x417319, then built by the vector ctor
            // iterator sub_46b8e8: a JS Array of 0x90 CCoarseSchedulerBucket elements (§7b; WorldScheduler.md §E.3b).
            // new memory is zero-filled, so each element is zeroInit'ed.
            const page = [];
            for (let n = 0; n < 0x90; n++) {
                page[n] = new CCoarseSchedulerBucket();
            }
            if (page) {                                // X9: kept literally
                crtVecCtor(page, 0x14, 0x90, 0x417840, 0);
            }
            this.slotPages[0][dayOfYear] = page;             // 0x41733f..0x41734a (NULL is stored too)
        }
        // mov cl,0xa -> ecx = 0xa; div, unsigned
        const tenMinSlot = (((minutes >>> 0) % 0x3c) / 10) >>> 0;
        minutes = (minutes - ((minutes >>> 0) % 10)) | 0;
        // CPtr set, returns this
        const timePtr = new CPtr();             // stack-local struct
        const timeRef = timePtr.setValue(minutes);
        const idx = (Math.imul(tm.field_0x8, 6) + tenMinSlot) | 0;
        const slotList = this.slotPages[0][dayOfYear][idx];        // + (*(this+0x28))[0][movsx si]
        // CPtr value
        return slotList.addEvent(target, code, timeRef.field_0x0);
    }

    // Original: sub_4173a6 at 0x4173a6
    // Slot +0x04: this->vt[0]().
    seekFirstEvent() {
        return this.advanceToNextEvent();
    }

    // Original: sub_416f10 at 0x416f10
    // CCoarseScheduler ctor (fastcall, ecx = this). Returns this.
    /** Constructor (CCoarseScheduler). */
    initCoarseScheduler(): any {
        this.initScheduler();                   // base ctor (CScheduler)
        setClass(this, CCoarseScheduler);
        let i = 0;
        do {
            // UNVERIFIED: WorldScheduler.md Open question #2 — pages (+0x4) is left pointing at the freed pages
            // (the pointer stays as it is); sub_416ff3 still reads them.
            crtOperatorDelete(this.pages[i]);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        this.currentSlot = 0;
        // operator new(0x14) @0x416f60: raw buffer of 5 page pointers, see the file header.
        // Its entries are all written by the loop below before any read.
        this.slotPages = new Array(5).fill(0);
        i = 0;
        do {
            // operator new(0x5d0) @0x416f80: raw buffer of 0x174 pointers, see the file header
            const dayArray = new Array(0x174).fill(0);
            this.slotPages[i] = dayArray;
            let j = 0;
            do {
                this.slotPages[i][j] = 0;
                j = int16(j + 1);
            } while (uint16(j) < 0x174);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        return this;
    }
}

// Original: sub_4177e0 at 0x4177e0
// Destroy an E.3b day array: vector dtor iterator over 0x90 CCoarseSchedulerBucket (dtor sub_417810).
/** Destroys the 0x90 per-slot event lists of the coarse scheduler. */
export function destroyCoarseSchedulerDayLists(dayLists: any) {
    return crtVecDtor(dayLists, 0x14, 0x90, 0x417810);
}
