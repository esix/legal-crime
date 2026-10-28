// Game-event scheduler with 10-minute resolution (extends CScheduler): a time wheel of 6 slots per hour,
// 0x90 buckets per day. slotPages is an array of 5 pages; each page is an array of 0x174 days (0 = not allocated);
// each day is an array of 0x90 CCoarseSchedulerBucket event lists, indexed by hour * 6 + slot.
// Original: vtable 0x477844, size 0x30.
// <imports>
import { int16, localRef, ugt, uint16 } from "../runtime/mem.ts";
import { CCoarseSchedulerBucket, CScheduler, SCHED_BUCKET_SIZE, SCHED_DAYS_PER_PAGE, SCHED_LAST_DAY, SCHED_LAST_HOUR, SCHED_MINUTES_PER_HOUR, SCHED_PAGE_COUNT, SCHED_SECONDS_PER_MINUTE, setClass } from "./classes.ts";
import { crtOperatorDelete, crtVecCtor, crtVecDtor, gmtime } from "./crt.ts";
import { LIST_OP } from "./ids.ts";
import { appendErrorLog } from "./textLog.ts";
// </imports>
import type { CGameObject } from "./classes.ts";
import type { CrtTm } from "./crt.ts";

// Ten-minute slots of an hour.
const SLOTS_PER_HOUR = 6;
// The last slot of an hour.
const LAST_SLOT = 5;
// Buckets of a day: one per slot (24 * 6).
const SLOT_BUCKETS_PER_DAY = 0x90;
// Minutes per slot.
const MINUTES_PER_SLOT = 10;

export class CCoarseScheduler extends CScheduler {
    declare slotPages: (CCoarseSchedulerBucket[] | 0)[][];   // set by the constructor and never cleared
    declare currentSlot: number;
    // Original: sub_416fc8 at 0x416fc8
    // Returns the first event of the current bucket.
    getCurrentEvent() {
        const idx = (Math.imul(this.currentHour, SLOTS_PER_HOUR) + this.currentSlot) | 0;
        const bucket = (this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[])[idx];
        return bucket.seekRecord(LIST_OP.FIRST, 0);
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
        if (slotIdx < SLOTS_PER_HOUR) {
            do {
                // UNVERIFIED: this reads the base class's page array (pages), whose pages the constructor freed
                // (use-after-free in the original). Here they keep the zeros written by the base constructor, so
                // the count is 0; in the original the heap may hand the same blocks back to the constructor's
                // slotPages allocations, in which case this would read live day arrays.
                const dayBuckets = this.pages[this.cursorPage][this.cursorDay];
                if (dayBuckets) {
                    const idx = (Math.imul(this.cursorHour, SLOTS_PER_HOUR) + slotIdx) | 0;
                    result = (result + int16(dayBuckets[idx].items.getCount())) | 0;
                }
                slotIdx = int16(slotIdx + 1);
            } while (slotIdx < SLOTS_PER_HOUR);
        }
        return result;
    }

    // Original: sub_417080 at 0x417080
    // Advances the cursor hour, wrapping into day and page; resets cursorMinute.
    advanceCursorHour() {
        this.cursorHour = (this.cursorHour + 1) >>> 0;
        let result = this.cursorHour;
        if (ugt(result, SCHED_LAST_HOUR)) {
            result = 0;
            this.cursorHour = 0;
            this.cursorDay = (this.cursorDay + 1) >>> 0;
            if (ugt(this.cursorDay, SCHED_LAST_DAY)) {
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
        let count: number;
        const dayBuckets = this.slotPages[0][this.currentDay];
        if (dayBuckets) {
            const idx = (Math.imul(this.currentHour, SLOTS_PER_HOUR) + this.currentSlot) | 0;
            count = dayBuckets[idx].items.getCount();
            // UNVERIFIED: the original sets only the low 16 bits of the return value; the upper half is garbage
            // there. No caller uses the return value.
            if (int16(count) !== 0) {
                return count;
            }
        }
        for (;;) {
            this.currentSlot = (this.currentSlot + 1) >>> 0;
            if (ugt(this.currentSlot, LAST_SLOT)) {
                this.currentSlot = 0;
                this.currentHour = (this.currentHour + 1) >>> 0;
                if (ugt(this.currentHour, SCHED_LAST_HOUR)) {
                    // UNVERIFIED: after the "Full year" wrap currentDay exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.slotPages[0][this.currentDay]) {
                        destroyCoarseSchedulerDayLists(this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[]);
                        crtOperatorDelete(this.slotPages[0][this.currentDay]);
                    }
                    this.slotPages[0][this.currentDay] = 0;
                    this.currentHour = 0;
                    this.currentDay = (this.currentDay + 1) >>> 0;
                    if (ugt(this.currentDay, SCHED_LAST_DAY)) {
                        this.yearOverflowCount = (this.yearOverflowCount + 1) >>> 0;
                        appendErrorLog("Bang: Full year!", 0x1ab);
                    }
                }
            }
            if (this.slotPages[0][this.currentDay]) {
                const idx = (Math.imul(this.currentHour, SLOTS_PER_HOUR) + this.currentSlot) | 0;
                count = (this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[])[idx].items.getCount();
                if (int16(count) !== 0) {
                    break;
                }
            }
        }
        return count;
    }

    // Original: sub_417202 at 0x417202
    // Deletes the current event of the current bucket, then advances to the next event.
    removeCurrentEvent() {
        const idx = (Math.imul(this.currentHour, SLOTS_PER_HOUR) + this.currentSlot) | 0;
        const bucket = (this.slotPages[0][this.currentDay] as CCoarseSchedulerBucket[])[idx];
        if (bucket.seek(LIST_OP.FIRST, 0)) {
            bucket.removeCurrent();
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
                        const bucket = (this.slotPages[i][j] as CCoarseSchedulerBucket[])[k];
                        bucket.removeAll(target);
                        k = int16(k + 1);
                    } while (uint16(k) < SLOT_BUCKETS_PER_DAY);
                }
                j = int16(j + 1);
            } while (uint16(j) < SCHED_DAYS_PER_PAGE);
            i = int16(i + 1);
        } while (uint16(i) < SCHED_PAGE_COUNT);
        return this.advanceToNextEvent();
    }

    // Original: sub_4172d7 at 0x4172d7
    // Schedules an event at time (in minutes); the stored time is rounded down to a multiple of 10.
    scheduleEvent(target: CGameObject, code: number, time: number) {
        const seconds = localRef(Math.imul(time, SCHED_SECONDS_PER_MINUTE));
        // The original does not check gmtime's result for NULL here.
        const tm = gmtime(seconds) as CrtTm;
        // tm_yday is read as 16 bits.
        const dayOfYear = int16(tm.tm_yday);
        if (!this.slotPages[0][dayOfYear]) {
            // Allocate the day: SLOT_BUCKETS_PER_DAY buckets, then run the vector constructor over them.
            const dayBuckets = [];
            for (let n = 0; n < SLOT_BUCKETS_PER_DAY; n++) {
                dayBuckets[n] = new CCoarseSchedulerBucket();
            }
            if (dayBuckets) {                                // always true; kept as in the original
                crtVecCtor(dayBuckets, SCHED_BUCKET_SIZE, SLOT_BUCKETS_PER_DAY, (bucket: CCoarseSchedulerBucket) => bucket.initCoarseSchedulerBucket(), 0);
            }
            this.slotPages[0][dayOfYear] = dayBuckets;
        }
        // unsigned division
        const tenMinSlot = (((time >>> 0) % SCHED_MINUTES_PER_HOUR) / MINUTES_PER_SLOT) >>> 0;
        const roundedTime = (time - ((time >>> 0) % MINUTES_PER_SLOT)) | 0;
        const idx = (Math.imul(tm.tm_hour, SLOTS_PER_HOUR) + tenMinSlot) | 0;
        const bucket = this.slotPages[0][dayOfYear][idx];
        return bucket.addEvent(target, code, roundedTime >>> 0);
    }

    // Original: sub_4173a6 at 0x4173a6
    /** Wrapper calling advanceToNextEvent; used at world init and reset */
    seekFirstEvent() {
        return this.advanceToNextEvent();
    }

    // Original: sub_416f10 at 0x416f10
    // Frees the base class's pages and allocates the 5 slotPages pages instead.
    /** Constructor (CCoarseScheduler). */
    initCoarseScheduler(): this {
        this.initScheduler();
        setClass(this, CCoarseScheduler);
        let i = 0;
        do {
            // UNVERIFIED: pages is left pointing at the freed pages; countPendingEventsInHour still reads them.
            crtOperatorDelete(this.pages[i]);
            i = int16(i + 1);
        } while (uint16(i) < SCHED_PAGE_COUNT);
        this.currentSlot = 0;
        // 5 page pointers, all written by the loop below before any read.
        this.slotPages = new Array(SCHED_PAGE_COUNT).fill(0);
        i = 0;
        do {
            const dayArray = new Array(SCHED_DAYS_PER_PAGE).fill(0);
            this.slotPages[i] = dayArray;
            let j = 0;
            do {
                this.slotPages[i][j] = 0;
                j = int16(j + 1);
            } while (uint16(j) < SCHED_DAYS_PER_PAGE);
            i = int16(i + 1);
        } while (uint16(i) < SCHED_PAGE_COUNT);
        return this;
    }
}

// Original: sub_4177e0 at 0x4177e0
// Runs the vector destructor over a day's CCoarseSchedulerBucket entries.
/** Destroys a day's SLOT_BUCKETS_PER_DAY ten-minute buckets of the coarse scheduler. */
export function destroyCoarseSchedulerDayLists(dayBuckets: CCoarseSchedulerBucket[]) {
    return crtVecDtor(dayBuckets, SCHED_BUCKET_SIZE, SLOT_BUCKETS_PER_DAY, (bucket: CCoarseSchedulerBucket, flags: number) => bucket.destructCoarseSchedulerBucket(flags));
}
