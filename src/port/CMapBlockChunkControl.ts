// A control carrying a chunk of up to 20 map block records (three int16 each) for the map setup.
// Extends CControl.
// Original: vtable 0x475ff8, size 0x8c.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { CControl, MapBlockRecord, copyBlockRecords, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CGameInput, CGameOutput, CMapSetupControl } from "./classes.ts";
// </imports>

// vtable 0x475ff8
export class CMapBlockChunkControl extends CControl {
    blockRecords = Array.from({ length: 20 }, () => new MapBlockRecord());   // +0x10 MapBlockRecord[20], 20 entries
    blockRecordCount = 0;                                                    // +0x88 int16

    // Original: sub_403e10 at 0x403e10
    /** Deserializes the chunk: the record count, then x, y and block type (int16 each) per record. */
    readFromStream(stream: CGameInput) {
        this.blockRecordCount = stream.readInt16();
        // Original bug: the original reads past the end of blockRecords when the stream-supplied count is over 20 (no
        // clamp; element 20 aliases blockRecordCount itself, later ones lie past the object). Here the access past
        // the array throws.
        for (let i = 0; i < this.blockRecordCount; i++) {
            const record = this.blockRecords[i];
            record.x = stream.readInt16();
            record.y = stream.readInt16();
            record.blockType = stream.readInt16();
        }
    }

    // Original: sub_403e86 at 0x403e86
    /** Serializes the chunk: the record count, then x, y and block type (int16 each) per record. */
    writeToStream(stream: CGameOutput) {
        stream.writeInt16(this.blockRecordCount);
        for (let idx = 0; idx < this.blockRecordCount; idx++) {
            // Original bug: the original reads past the end of blockRecords when blockRecordCount is over 20;
            // here the access throws.
            const record = this.blockRecords[idx];
            stream.writeInt16(record.x);
            stream.writeInt16(record.y);
            stream.writeInt16(record.blockType);
        }
    }

    // Original: sub_403f00 at 0x403f00
    /**
     * Appends the records to the map setup control.
     *
     * Returns 1.
     */
    onTimerEvent(eventCode: number) {
        const mapSetup = G.currentMapSetupControl;                      // stored by CMapSetupControl.onTimerEvent
        (mapSetup as CMapSetupControl).appendBlockRecords(this.blockRecords, this.blockRecordCount);
        return 1;
    }

    // Original: sub_404be0 at 0x404be0
    getFactoryId() {
        // The original sets only the low byte; the upper 24 bits are stale.
        return FACTORY_ID.MAP_BLOCK_CHUNK;
    }

    // Original: sub_403da1 at 0x403da1
    /**
     * Constructor (CMapBlockChunkControl).
     *
     * Copies count records, from records[first]. Returns this.
     */
    initMapBlockChunkControl(records: MapBlockRecord[], first: number, count: number): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CMapBlockChunkControl);
        // records is the CMapSetupControl's record array.
        // Original bug: the original can overflow blockRecords here (no clamp: a count over 20 overwrites
        // blockRecordCount and memory past the object); the port has no memory past the object, so the overwrite is
        // not reproduced: the copy throws there.
        copyBlockRecords(this.blockRecords, 0, records, first, int16(count));
        this.blockRecordCount = int16(count);
        return this;
    }

    // Original: sub_403de5 at 0x403de5
    /**
     * Default constructor (CMapBlockChunkControl).
     *
     * Returns this. blockRecords is not initialised.
     */
    initMapBlockChunkControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CMapBlockChunkControl);
        this.blockRecordCount = 0;
        return this;
    }
}
