// Game-event scheduler with 10-minute resolution (extends CScheduler): a time wheel of 6 slots per hour,
// 0x90 buckets per day. slotPages is an array of 5 pages; each page is an array of 0x174 days (0 = not allocated);
// each day is an array of 0x90 CCoarseSchedulerBucket event lists, indexed by hour * 6 + slot.
// Original: vtable 0x477844, size 0x30.
// <imports>
import { int16, localRef, ugt, uint16 } from "../runtime/mem.ts";
import { CCoarseSchedulerBucket, CScheduler, setClass } from "./classes.ts";
import { crtOperatorDelete, crtVecCtor, crtVecDtor, gmtime } from "./crt.ts";
import { appendErrorLog } from "./textLog.ts";
// </imports>
import type { CGameObject } from "./classes.ts";
import type { CrtTm } from "./crt.ts";

export class CCoarseScheduler extends CScheduler {
    declare slotPages: (CCoarseSchedulerBucket[] | 0)[][];   // set by the constructor and never cleared
    declare currentSlot: number;
    // Original: sub_416fc8 at 0x416fc8
    // Returns the first event of the current bucket.
    getCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
        const list = (this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[])[idx];
        return list.seekRecord(4, 0);
    }

    // Original: sub_416ff3 at 0x416ff3
    // Counts the pending events from the cursor to the last slot of the cursor hour.
    countPendingEventsInHour() {
        let result = 0;
        const slot = this.currentSlot;
        if (ugt(slot, this.cursorMinute)) {
            this.cursorMinute = slot >>> 0;
        }
        let slotIdx = int16(this.cursorMinute);
        if (slotIdx < 6) {
            do {
                // UNVERIFIED: this reads the base class's page array (pages), whose pages the constructor freed
                // (use-after-free in the original). Here they keep the zeros written by the base constructor, so
                // the count is 0; in the original the heap may hand the same blocks back to the constructor's
                // slotPages allocations, in which case this would read live day arrays.
                const dayLists = this.pages[this.cursorPage][this.cursorDay];
                if (dayLists) {
                    const idx = (Math.imul(this.cursorHour, 6) + slotIdx) | 0;
                    result = (result + int16(dayLists[idx].items.getCount())) | 0;
                }
                slotIdx = int16(slotIdx + 1);
            } while (slotIdx < 6);
        }
        return result;
    }

    // Original: sub_417080 at 0x417080
    // Advances the cursor hour, wrapping into day and page; resets cursorMinute.
    advanceCursorHour() {
        this.cursorHour = (this.cursorHour + 1) >>> 0;
        let result = this.cursorHour;
        if (ugt(result, 0x17)) {
            result = 0;
            this.cursorHour = 0;
            this.cursorDay = (this.cursorDay + 1) >>> 0;
            if (ugt(this.cursorDay, 0x173)) {
                this.cursorDay = 0;
                // UNVERIFIED: the original never bounds-checks cursorPage against 5.
                this.cursorPage = (this.cursorPage + 1) >>> 0;
            }
        }
        this.cursorMinute = 0;
        return result;
    }

    // Original: sub_4170b2 at 0x4170b2
    // Advances slot / hour / day to the next non-empty bucket of page 0, freeing each day left behind.
    advanceToNextEvent() {
        let result;
        const dayLists = this.slotPages[0][this.currentDay];
        if (dayLists) {
            const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
            result = dayLists[idx].items.getCount();
            // UNVERIFIED: the original sets only the low 16 bits of the return value; the upper half is garbage
            // there. No caller uses the return value.
            if (int16(result) !== 0) {
                return result;
            }
        }
        for (;;) {
            this.currentSlot = (this.currentSlot + 1) >>> 0;
            if (ugt(this.currentSlot, 5)) {
                this.currentSlot = 0;
                this.currentHour = (this.currentHour + 1) >>> 0;
                if (ugt(this.currentHour, 0x17)) {
                    // UNVERIFIED: after the "Full year" wrap currentDay exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.slotPages[0][this.currentDay]) {
                        destroyCoarseSchedulerDayLists(this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[]);
                        crtOperatorDelete(this.slotPages[0][this.currentDay]);
                    }
                    this.slotPages[0][this.currentDay] = 0;
                    this.currentHour = 0;
                    this.currentDay = (this.currentDay + 1) >>> 0;
                    if (ugt(this.currentDay, 0x173)) {
                        this.yearOverflowCount = (this.yearOverflowCount + 1) >>> 0;
                        appendErrorLog("Bang: Full year!", 0x1ab);
                    }
                }
            }
            if (this.slotPages[0][this.currentDay]) {
                const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
                result = (this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[])[idx].items.getCount();
                if (int16(result) !== 0) {
                    break;
                }
            }
        }
        return result;
    }

    // Original: sub_417202 at 0x417202
    // Deletes the current event of the current bucket, then advances to the next event.
    removeCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 6) + this.currentSlot) | 0;
        const list = (this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[])[idx];
        if (list.seek(4, 0)) {
            list.removeCurrent();
        }
        return this.advanceToNextEvent();
    }

    // Original: sub_417242 at 0x417242
    // Removes every event of target from every bucket of every page, then advances to the next event.
    removeEventsFor(target: CGameObject) {
        let i = 0;
        do {
            let j = 0;
            do {
                if (this.slotPages[i][j]) {
                    let k = 0;
                    do {
                        // re-read every iteration
                        const list = (this.slotPages[i][j] as CCoarseSchedulerBucket[])[k];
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
    // Schedules an event at time (in minutes); the stored time is rounded down to a multiple of 10.
    scheduleEvent(target: CGameObject, code: number, time: number) {
        let minutes = time;
        const seconds = localRef(Math.imul(minutes, 0x3c));
        // The original does not check gmtime's result for NULL here.
        const tm = gmtime(seconds) as CrtTm;
        // tm_yday is read as 16 bits.
        const dayOfYear = int16(tm.tm_yday);
        if (!this.slotPages[0][dayOfYear]) {
            // Allocate the day: 0x90 buckets, then run the vector constructor over them.
            const page = [];
            for (let n = 0; n < 0x90; n++) {
                page[n] = new CCoarseSchedulerBucket();
            }
            if (page) {
                crtVecCtor(page, 0x14, 0x90, (bucket: CCoarseSchedulerBucket) => bucket.initCoarseSchedulerBucket(), 0);
            }
            this.slotPages[0][dayOfYear] = page;
        }
        // unsigned division
        const tenMinSlot = (((minutes >>> 0) % 0x3c) / 10) >>> 0;
        minutes = (minutes - ((minutes >>> 0) % 10)) | 0;
        const timeRef = minutes >>> 0;
        const idx = (Math.imul(tm.tm_hour, 6) + tenMinSlot) | 0;
        const slotList = this.slotPages[0][dayOfYear][idx];
        return slotList.addEvent(target, code, timeRef);
    }

    // Original: sub_4173a6 at 0x4173a6
    seekFirstEvent() {
        return this.advanceToNextEvent();
    }

    // Original: sub_416f10 at 0x416f10
    // Frees the base class's pages and allocates the 5 slotPages pages instead.
    /** Constructor (CCoarseScheduler). */
    initCoarseScheduler(): any {
        this.initScheduler();
        setClass(this, CCoarseScheduler);
        let i = 0;
        do {
            // UNVERIFIED: pages is left pointing at the freed pages; countPendingEventsInHour still reads them.
            crtOperatorDelete(this.pages[i]);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        this.currentSlot = 0;
        // 5 page pointers, all written by the loop below before any read.
        this.slotPages = new Array(5).fill(0);
        i = 0;
        do {
            // 0x174 day pointers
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
// Runs the vector destructor over a day's 0x90 CCoarseSchedulerBucket entries.
/** Destroys the 0x90 per-slot event lists of the coarse scheduler. */
export function destroyCoarseSchedulerDayLists(dayLists: CCoarseSchedulerBucket[]) {
    return crtVecDtor(dayLists, 0x14, 0x90, (bucket: CCoarseSchedulerBucket, flags: number) => bucket.destructCoarseSchedulerBucket(flags));
}
