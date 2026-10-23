// A control carrying a chunk of up to 20 map block records (three int16 each) for the map setup.
// Extends CControl.
// Original: vtable 0x475ff8, size 0x8c.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, int16, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.js";
// </imports>

// vtable 0x475ff8
export class CMapBlockChunkControl extends CControl {
    // Original: sub_403e10 at 0x403e10
    // Returns the result of the last stream call.
    readFromStream(stream: any) {
        let lastResult = stream.readInt16(ref(this, 'field_0x88'));
        let idx = 0;
        if (int16(this.blockRecordCount) > idx) {
            do {
                // UNVERIFIED: the original reads past the end of blockRecords when the stream-supplied count is over
                // 20 (no clamp; element 20 aliases blockRecordCount itself, later ones lie past the object).
                const record = this.blockRecords[idx];
                stream.readInt16(ref(record, 'field_0x0'));
                stream.readInt16(ref(record, 'field_0x2'));
                lastResult = stream.readInt16(ref(record, 'field_0x4'));
                idx = int16(idx + 1);
            } while (int16(this.blockRecordCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_403e86 at 0x403e86
    // Returns the result of the last stream call.
    writeToStream(stream: any) {
        let lastResult = stream.writeInt16(this.blockRecordCount);
        let idx = 0;
        if (int16(this.blockRecordCount) > idx) {
            do {
                // UNVERIFIED: the original reads past the end of blockRecords when blockRecordCount is over 20.
                const record = this.blockRecords[idx];
                stream.writeInt16(record.field_0x0);
                stream.writeInt16(record.field_0x2);
                lastResult = stream.writeInt16(record.field_0x4);
                idx = int16(idx + 1);
            } while (int16(this.blockRecordCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_403f00 at 0x403f00
    // Appends the records to the map setup control. Returns 1.
    onTimerEvent(eventCode: number) {
        const control01 = G.data_4a0cbc;                      // stored by CMapSetupControl.onTimerEvent
        control01.appendBlockRecords(fieldPtr(this, 0x10), this.blockRecordCount);
        return 1;
    }

    // Original: sub_404be0 at 0x404be0
    // Returns the factory type id.
    getFactoryId() {
        // The original sets only the low byte; the upper 24 bits are stale.
        return 0x1f;
    }

    // Original: sub_403da1 at 0x403da1
    // Copies count records. Returns this.
    /** Constructor (CMapBlockChunkControl). */
    initMapBlockChunkControl(records: any, count: number): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapBlockChunkControl);
        const byteCount = int16(count) * 6;
        // records points into the CMapSetupControl's record array.
        // UNVERIFIED: the original can overflow blockRecords here (no clamp: a count over 20 overwrites
        // blockRecordCount and past the object).
        memmove(fieldPtr(this, 0x10), records, byteCount);
        this.blockRecordCount = int16(count);
        return this;
    }

    // Original: sub_403de5 at 0x403de5
    // Returns this. blockRecords is not initialised.
    /** Default constructor (CMapBlockChunkControl). */
    initMapBlockChunkControlDefault(): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapBlockChunkControl);
        this.blockRecordCount = 0;
        return this;
    }
}
