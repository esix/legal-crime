// Control carrying one chunk of up to 30 map start points ({field_0x0, field_0x2}, int16 each) from the map setup
// control; executing it appends them back to that control. Extends CControl.
// The startPoints array is copied as a raw block through fieldPtr(this, 0x10); stream reads go through ref() on
// the element's int16 members.
// Original: vtable 0x476064, size 0x8c.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, int16, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.js";
// </imports>

// vtable 0x476064
export class CMapStartPointChunkControl extends CControl {
    // Original: sub_403fa0 at 0x403fa0
    // Reads the control from a stream. Returns the result of the last stream call.
    readFromStream(stream: any) {
        let lastResult = stream.readInt16(ref(this, 'field_0x88'));
        let idx = 0;
        if (int16(this.startPointCount) > idx) {
            do {
                // UNVERIFIED: the original reads past the end of startPoints here when startPointCount > 30 (the count
                // comes from the stream, unclamped; element 30 aliases startPointCount itself, later ones lie past the
                // 0x8c-byte object).
                const point = this.startPoints[idx];
                stream.readInt16(ref(point, 'field_0x0'));
                lastResult = stream.readInt16(ref(point, 'field_0x2'));
                idx = int16(idx + 1);
            } while (int16(this.startPointCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_404004 at 0x404004
    // Writes the control to a stream. Returns the result of the last stream call.
    writeToStream(stream: any) {
        let lastResult = stream.writeInt16(this.startPointCount);
        let idx = 0;
        if (int16(this.startPointCount) > idx) {
            do {
                // UNVERIFIED: the original reads past the end of startPoints here when startPointCount > 30.
                const point = this.startPoints[idx];
                stream.writeInt16(point.field_0x0);
                lastResult = stream.writeInt16(point.field_0x2);
                idx = int16(idx + 1);
            } while (int16(this.startPointCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_404067 at 0x404067
    // Execute: appends this chunk's start points to the map setup control. The event code is never read.
    onTimerEvent(eventCode: number) {
        const control01 = G.data_4a0cbc;                      // CMapSetupControl stored by sub_403457
        control01.appendStartPoints(fieldPtr(this, 0x10), this.startPointCount);
        return 1;
    }

    // Original: sub_404bf0 at 0x404bf0
    // Returns the factory type id.
    getFactoryId() {
        return 0x20;
    }

    // Original: sub_403f30 at 0x403f30
    // Copies `count` start points from srcPoints.
    /** Constructor (CMapStartPointChunkControl). */
    initMapStartPointChunkControl(srcPoints: any, count: number): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapStartPointChunkControl);
        const byteCount = int16(count) << 2;
        // srcPoints points into the map setup control's start-point array.
        // UNVERIFIED: the original can overflow startPoints here (no clamp: count > 30 overwrites startPointCount and
        // memory past the object).
        memmove(fieldPtr(this, 0x10), srcPoints, byteCount);
        this.startPointCount = int16(count);
        return this;
    }

    // Original: sub_403f72 at 0x403f72
    // startPoints is not initialised.
    /** Default constructor (CMapStartPointChunkControl). */
    initMapStartPointChunkControlDefault(): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapStartPointChunkControl);
        this.startPointCount = 0;
        return this;
    }
}
