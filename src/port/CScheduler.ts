// CScheduler — vtable 0x477808, size 0x28 (docs/specs/structs/WorldScheduler.md §C, §E).
// Strict port of the 1-minute time-wheel scheduler.
//
// Representation of the raw buffers (WorldScheduler.md §E; not classes in _layouts.json):
//   pages (+0x4)            -> page array (E.1): operator new(0x14) raw pointer buffer = JS Array of 5
//                           pointers (a typed array cannot hold object pointers), each value a page.
//   page                 -> (E.2): operator new(0x5d0) raw pointer buffer = JS Array of 0x174 pointers,
//                           each value a day array or 0.
//   day array            -> (E.3a): operator new(0x7080) + __vec_ctor sub_46b8e8 = JS Array of 0x5a0 zeroInit'ed
//                           CSchedulerBucket (stride 0x14, §7b). The C address `idx*0x14 + day` is `day[idx]`,
//                           and `idx*0x14 + day + 4` (the bucket's CList) is `day[idx].pages (+0x4)`.
// The CRT shims sub_46b8e8 / sub_46b7c4 (vector ctor/dtor iterators, crt.js) address element i as `p[i]`.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { int16, localRef, ugt, uint16 } from "../runtime/mem.js";
import { CSchedulerBucket, setClass } from "./classes.ts";
import { crtAssert, crtOperatorDelete, crtVecCtor, crtVecDtor, gmtime } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>
import type { CGameObject } from "./classes.ts";

// vtable 0x477808
export class CScheduler {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_416b30 at 0x416b30
    // Slot +0x08: current bucket ->vt[0xc](4, 0) = first event record of the current bucket.
    /** Return the first event record of the current bucket */
    getCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
        const list = this.pages[0][this.currentDay][idx];
        return list.seekRecord(4, 0);
    }

    // Original: sub_416b60 at 0x416b60
    // Slot +0x0c: number of pending events from the cursor (+0x18 page, +0x1c day, +0x20 hour,
    // +0x24 minute) to minute 59 of that hour.
    /** Count queued events from the cursor to the end of the cursor hour */
    countPendingEventsInHour() {
        let result = 0;
        const minute = this.currentMinute;
        if (ugt(minute, this.cursorMinute)) {
            this.cursorMinute = minute >>> 0;
        }
        let minuteIdx = int16(this.cursorMinute);                // WorldScheduler.md overlap +0x24
        if (minuteIdx < 0x3c) {
            do {
                // re-read every iteration
                const dayLists = this.pages[this.cursorPage][this.cursorDay];
                if (dayLists) {
                    const idx = (Math.imul(this.cursorHour, 0x3c) + minuteIdx) | 0;
                    // CList count, word
                    result = (result + int16(dayLists[idx].field_0x4.getCount())) | 0;
                }
                minuteIdx = int16(minuteIdx + 1);
            } while (minuteIdx < 0x3c);
        }
        return result;
    }

    // Original: sub_416be4 at 0x416be4
    // Slot +0x10: advance the cursor hour (+0x20), wrapping into day (+0x1c) and page (+0x18); minute (+0x24) = 0.
    /** Step the counting cursor one hour forward, wrapping day/page; reset minute */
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
        return result;                                  // eax at 0x416c15
    }

    // Original: sub_416c16 at 0x416c16
    // Slot +0x00: advance (minute +0x14, hour +0x10, day +0xc) to the next non-empty bucket of page 0.
    /** Advance day/hour/minute to the next non-empty bucket, freeing finished days */
    advanceToNextEvent() {
        let result;
        const dayLists = this.pages[0][this.currentDay];
        if (dayLists) {
            const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
            result = dayLists[idx].field_0x4.getCount();
            // UNVERIFIED: sub_414d80 sets only ax; the upper 16 bits of the returned eax are the CList
            // pointer's high half in the original and are not modelled. No caller of slot +0 uses eax.
            if (int16(result) !== 0) {
                return result;
            }
        }
        for (;;) {                                      // loop head 0x416c86
            this.currentMinute = (this.currentMinute + 1) >>> 0;
            if (ugt(this.currentMinute, 0x3b)) {
                this.currentMinute = 0;
                this.currentHour = (this.currentHour + 1) >>> 0;
                if (ugt(this.currentHour, 0x17)) {
                    // UNVERIFIED: after the "Full year" wrap currentDay (+0xc) exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.pages[0][this.currentDay]) {
                        destroySchedulerDayLists(this.pages[0][this.currentDay]);
                        crtOperatorDelete(this.pages[0][this.currentDay]);   // operator delete
                    }
                    this.pages[0][this.currentDay] = 0;
                    this.currentHour = 0;
                    this.currentDay = (this.currentDay + 1) >>> 0;
                    if (ugt(this.currentDay, 0x173)) {
                        this.yearOverflowCount = (this.yearOverflowCount + 1) >>> 0;
                        appendErrorLog(0x4777b4, 0x111);           // "Bang: Full year!"
                    }
                }
            }
            if (this.pages[0][this.currentDay]) {
                const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
                result = this.pages[0][this.currentDay][idx].field_0x4.getCount();
                if (int16(result) !== 0) {
                    break;
                }
            }
        }
        return result;                                  // eax from sub_414d80
    }

    // Original: sub_416d62 at 0x416d62
    // Slot +0x14: delete the current event of the current bucket, then this->vt[0]().
    /** Delete the current bucket's first event, then advance to the next event */
    removeCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
        const list = this.pages[0][this.currentDay][idx];
        if (list.seek(4, 0)) {
            list.removeCurrent();
        }
        return this.advanceToNextEvent();
    }

    // Original: sub_416da0 at 0x416da0
    // Slot +0x18 (thiscall, ret 4): remove every event of arg2 from every bucket of every page, then this->vt[0]().
    /** Remove all events of target from every bucket, then advance to next event */
    removeEventsFor(target: CGameObject) {
        let i = 0;
        do {
            let j = 0;
            do {
                if (this.pages[i][j]) {
                    let k = 0;
                    do {
                        // re-read every iteration
                        const list = this.pages[i][j][k];
                        list.removeAll(target);
                        k = int16(k + 1);
                    } while (uint16(k) < 0x5a0);
                }
                j = int16(j + 1);
            } while (uint16(j) < 0x174);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        return this.advanceToNextEvent();
    }

    // Original: sub_416e35 at 0x416e35
    // Slot +0x1c (thiscall, ret 0xc): schedule (target arg2, int16 code arg3, uint32 minute time arg4).
    /** Queue an event (target, code) at the given minute time, creating day storage */
    scheduleEvent(target: CGameObject, code: number, time: number) {
        // var_10 = arg4 * 0x3c (imul, 32-bit)
        const secondsRef = localRef(Math.imul(time, 0x3c));
        // CRT gmtime-style; returns struct tm* or 0
        const tm = gmtime(secondsRef);
        if (!tm) {
            crtAssert(0x4777c5, 0x4777cf, 0x149);      // noreturn assert
        }
        // tm_yday read as word
        // sub_46bfbc returns a CRT_tm record: +0x1c tm_yday, +0x8 tm_hour.
        const yday = int16(tm.field_0x1c);
        if (!this.pages[0][yday]) {
            // operator new(0x7080) @0x416e8c (= 0x5a0 * 0x14): new[] of 0x5a0 CSchedulerBucket built by the vector-ctor
            // iterator below (WorldScheduler.md §E.3a) -> JS Array of 0x5a0 zeroInit'ed elements.
            const dayLists = Array.from({ length: 0x5a0 }, () => new CSchedulerBucket());
            if (dayLists) {                                // X9: ported literally
                crtVecCtor(dayLists, 0x14, 0x5a0, 0x4177c0, 0);
            }
            this.pages[0][yday] = dayLists;           // 0x416eb2..0x416ebe (NULL is stored too)
        }
        const idx = (((time >>> 0) % 0x3c) + Math.imul(tm.field_0x8, 0x3c)) | 0;
        const list = this.pages[0][yday][idx];      // + (*(this+4))[0][ecx_2]
        return list.addEvent(target, code, time);
    }

    // Original: sub_416ef8 at 0x416ef8
    // Slot +0x04: this->vt[0]().
    /** Wrapper calling advanceToNextEvent; used at world init and reset */
    seekFirstEvent() {
        return this.advanceToNextEvent();
    }

    // Original: sub_416a97 at 0x416a97
    // CScheduler ctor (fastcall, ecx = this). Returns this.
    /** Constructor (CScheduler). */
    initScheduler(): any {
        setClass(this, CScheduler);
        this.yearOverflowCount = 0;
        this.currentDay = 0;
        this.currentHour = 0;
        this.currentMinute = 0;
        this.cursorPage = 0;
        this.cursorDay = 0;
        this.cursorHour = 0;
        this.cursorMinute = 0;
        // operator new(0x14) @0x416ac8: raw buffer of 5 page pointers; 0x416acd..0x416ad3: mov [this+4], eax.
        // No NULL check in the original. Zero-filled (X2); every entry is written by the loop below before any read.
        this.pages = new Array(5).fill(0);
        let i = 0;
        do {
            // operator new(0x5d0) @0x416ae8: raw buffer of 0x174 day-array pointers (no NULL check).
            const dayArray = new Array(0x174).fill(0);
            this.pages[i] = dayArray;
            let j = 0;                      // int16 counter bx
            do {
                this.pages[i][j] = 0;   // [(*(this+4))[i] + 4*movsx(bx)] = 0
                j = int16(j + 1);
            } while (uint16(j) < 0x174);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        return this;
    }



    vt8(...args: any[]): any { return (this as any).getCurrentEvent(...args); }   // call sites not yet resolved


    vt10(...args: any[]): any { return (this as any).advanceCursorHour(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeCurrentEvent(...args); }   // call sites not yet resolved


}

// Original: sub_417760 at 0x417760
// Destroy an E.3a day array: vector dtor iterator over 0x5a0 CSchedulerBucket (dtor sub_417790).
/** Destroys the scheduler's 0x5a0 per-slot event lists. */
export function destroySchedulerDayLists(dayLists: any) {
    return crtVecDtor(dayLists, 0x14, 0x5a0, 0x417790);
}
