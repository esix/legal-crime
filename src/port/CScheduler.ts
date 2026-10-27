// The world's event scheduler: a time wheel with one bucket (an event list) per game minute. Storage is 5 pages of
// 0x174 day slots; a day slot is 0 or an array of 0x5a0 (24 * 60) CSchedulerBucket objects, allocated when the first
// event of that day is scheduled and freed when the day has passed. Only page 0 is used for scheduling; a second
// cursor (page/day/hour/minute) is used to count pending events.
// Original: vtable 0x477808, size 0x28.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { int16, localRef, ugt, uint16 } from "../runtime/mem.ts";
import { CSchedulerBucket, setClass } from "./classes.ts";
import { crtAssert, crtOperatorDelete, crtVecCtor, crtVecDtor, gmtime } from "./crt.ts";
import { LIST_OP } from "./ids.ts";
import { appendErrorLog } from "./textLog.ts";
// </imports>
import type { CGameObject } from "./classes.ts";

// vtable 0x477808
export class CScheduler {
    declare pages: (CSchedulerBucket[] | 0)[][];   // set by the constructor and never cleared
    declare yearOverflowCount: number;
    declare currentDay: number;
    declare currentHour: number;
    declare currentMinute: number;
    declare cursorPage: number;
    declare cursorDay: number;
    declare cursorHour: number;
    declare cursorMinute: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_416b30 at 0x416b30
    /** Return the first event record of the current bucket */
    getCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
        const bucket = (this.pages[0][this.currentDay] as CSchedulerBucket[])[idx];
        return bucket.seekRecord(LIST_OP.FIRST, 0);
    }

    // Original: sub_416b60 at 0x416b60
    /** Count queued events from the cursor to the end of the cursor hour */
    countPendingEventsInHour() {
        let result = 0;
        const minute = this.currentMinute;
        if (ugt(minute, this.cursorMinute)) {
            this.cursorMinute = minute >>> 0;
        }
        let minuteIdx = int16(this.cursorMinute);
        if (minuteIdx < 0x3c) {
            do {
                // re-read every iteration
                const dayBuckets = this.pages[this.cursorPage][this.cursorDay];
                if (dayBuckets) {
                    const idx = (Math.imul(this.cursorHour, 0x3c) + minuteIdx) | 0;
                    result = (result + int16(dayBuckets[idx].items.getCount())) | 0;
                }
                minuteIdx = int16(minuteIdx + 1);
            } while (minuteIdx < 0x3c);
        }
        return result;
    }

    // Original: sub_416be4 at 0x416be4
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
                // UNVERIFIED: cursorPage is not bounds-checked against 5.
                this.cursorPage = (this.cursorPage + 1) >>> 0;
            }
        }
        this.cursorMinute = 0;
        return result;
    }

    // Original: sub_416c16 at 0x416c16
    /** Advance day/hour/minute to the next non-empty bucket, freeing finished days */
    advanceToNextEvent() {
        let count: number;
        const dayBuckets = this.pages[0][this.currentDay];
        if (dayBuckets) {
            const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
            count = dayBuckets[idx].items.getCount();
            // UNVERIFIED: the original returns only a 16-bit count; its upper 16 bits are leftover garbage, not
            // modelled here. No caller uses the return value.
            if (int16(count) !== 0) {
                return count;
            }
        }
        for (;;) {
            this.currentMinute = (this.currentMinute + 1) >>> 0;
            if (ugt(this.currentMinute, 0x3b)) {
                this.currentMinute = 0;
                this.currentHour = (this.currentHour + 1) >>> 0;
                if (ugt(this.currentHour, 0x17)) {
                    // UNVERIFIED: after the "Full year" wrap currentDay exceeds 0x173 and the original reads past
                    // the 0x174-entry page; here that key is absent and tests as 0.
                    if (this.pages[0][this.currentDay]) {
                        destroySchedulerDayLists(this.pages[0][this.currentDay] as CSchedulerBucket[]);
                        crtOperatorDelete(this.pages[0][this.currentDay]);
                    }
                    this.pages[0][this.currentDay] = 0;
                    this.currentHour = 0;
                    this.currentDay = (this.currentDay + 1) >>> 0;
                    if (ugt(this.currentDay, 0x173)) {
                        this.yearOverflowCount = (this.yearOverflowCount + 1) >>> 0;
                        appendErrorLog("Bang: Full year!", 0x111);
                    }
                }
            }
            if (this.pages[0][this.currentDay]) {
                const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
                count = (this.pages[0][this.currentDay] as CSchedulerBucket[])[idx].items.getCount();
                if (int16(count) !== 0) {
                    break;
                }
            }
        }
        return count;
    }

    // Original: sub_416d62 at 0x416d62
    /** Delete the current bucket's first event, then advance to the next event */
    removeCurrentEvent() {
        const idx = (Math.imul(this.currentHour, 0x3c) + this.currentMinute) | 0;
        const bucket = (this.pages[0][this.currentDay] as CSchedulerBucket[])[idx];
        if (bucket.seek(LIST_OP.FIRST, 0)) {
            bucket.removeCurrent();
        }
        return this.advanceToNextEvent();
    }

    // Original: sub_416da0 at 0x416da0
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
                        const bucket = (this.pages[i][j] as CSchedulerBucket[])[k];
                        bucket.removeAll(target);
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
    // `code` is int16; `time` is an unsigned game time in minutes.
    /** Queue an event (target, code) at the given minute time, creating day storage */
    scheduleEvent(target: CGameObject, code: number, time: number) {
        // minutes -> seconds (32-bit multiply)
        const secondsRef = localRef(Math.imul(time, 0x3c));
        const tm = gmtime(secondsRef);
        if (!tm) {
            crtAssert("r != NULL", "World\\ITERATOR.CPP", 0x149);      // does not return
        }
        // tm_yday is read as a word.
        const yday = int16(tm.tm_yday);
        if (!this.pages[0][yday]) {
            // new[] of 0x5a0 CSchedulerBucket, constructed by the vector constructor below.
            const dayBuckets = Array.from({ length: 0x5a0 }, () => new CSchedulerBucket());
            if (dayBuckets) {                                // always true; kept as in the original
                crtVecCtor(dayBuckets, 0x14, 0x5a0, (bucket: CSchedulerBucket) => bucket.initSchedulerBucket(), 0);
            }
            this.pages[0][yday] = dayBuckets;
        }
        const idx = (((time >>> 0) % 0x3c) + Math.imul(tm.tm_hour, 0x3c)) | 0;
        const bucket = this.pages[0][yday][idx];
        return bucket.addEvent(target, code, time);
    }

    // Original: sub_416ef8 at 0x416ef8
    /** Wrapper calling advanceToNextEvent; used at world init and reset */
    seekFirstEvent() {
        return this.advanceToNextEvent();
    }

    // Original: sub_416a97 at 0x416a97
    /** Constructor (CScheduler). */
    initScheduler(): this {
        setClass(this, CScheduler);
        this.yearOverflowCount = 0;
        this.currentDay = 0;
        this.currentHour = 0;
        this.currentMinute = 0;
        this.cursorPage = 0;
        this.cursorDay = 0;
        this.cursorHour = 0;
        this.cursorMinute = 0;
        // 5 page slots, each filled by the loop below.
        this.pages = new Array(5).fill(0);
        let i = 0;
        do {
            // 0x174 day slots
            const dayArray = new Array(0x174).fill(0);
            this.pages[i] = dayArray;
            let j = 0;                      // int16 counter
            do {
                this.pages[i][j] = 0;
                j = int16(j + 1);
            } while (uint16(j) < 0x174);
            i = int16(i + 1);
        } while (uint16(i) < 5);
        return this;
    }

}

// Original: sub_417760 at 0x417760
/** Destroys a day's 0x5a0 per-minute buckets. */
export function destroySchedulerDayLists(dayBuckets: CSchedulerBucket[]) {
    return crtVecDtor(dayBuckets, 0x14, 0x5a0, (bucket: CSchedulerBucket, flags: number) => bucket.destroySchedList(flags));
}
