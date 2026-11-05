// Control carrying one chunk of up to 30 map start points ({x, y}, int16 each) from the map setup
// control; executing it appends them back to that control. Extends CControl.
// The startPoints array is copied as a raw block through fieldPtrOf(this, "startPoints").
// Original: vtable 0x476064, size 0x8c.
// <imports>
import { G } from "../runtime/globals.ts";
import { fieldPtrOf, plainStruct } from "../runtime/layouts.ts";
import { int16 } from "../runtime/mem.ts";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CGameInput, CGameOutput, CMapSetupControl, MapStartPoint } from "./classes.ts";
// </imports>
import type { ElemPtr } from "../runtime/mem.ts";

// vtable 0x476064
// An element of startPoints (no vtable, size 0x4).
function newStartPoint(): MapStartPoint {
    return plainStruct("CMapStartPointChunkControl@0x10[]", { x: 0, y: 0 });
}

export class CMapStartPointChunkControl extends CControl {
    startPoints = Array.from({ length: 30 }, () => newStartPoint());   // +0x10 MapStartPoint[30], 30 entries
    startPointCount = 0;                                               // +0x88 int16

    // Original: sub_403fa0 at 0x403fa0
    // Reads the control from a stream.
    readFromStream(stream: CGameInput) {
        this.startPointCount = stream.readInt16();
        // Original bug: the original reads past the end of startPoints here when startPointCount > 30 (the count
        // comes from the stream, unclamped; element 30 aliases startPointCount itself, later ones lie past the
        // 0x8c-byte object). Here the access past the array throws.
        for (let i = 0; i < this.startPointCount; i++) {
            const point = this.startPoints[i];
            point.x = stream.readInt16();
            point.y = stream.readInt16();
        }
    }

    // Original: sub_404004 at 0x404004
    // Writes the control to a stream.
    writeToStream(stream: CGameOutput) {
        stream.writeInt16(this.startPointCount);
        let idx = 0;
        if (int16(this.startPointCount) > idx) {
            do {
                // Original bug: the original reads past the end of startPoints here when startPointCount > 30; here
                // the access throws.
                const point = this.startPoints[idx];
                stream.writeInt16(point.x);
                stream.writeInt16(point.y);
                idx = int16(idx + 1);
            } while (int16(this.startPointCount) > idx);
        }
    }

    // Original: sub_404067 at 0x404067
    // Execute: appends this chunk's start points to the map setup control. The event code is never read.
    onTimerEvent(eventCode: number) {
        const mapSetup = G.currentMapSetupControl;                      // stored by CMapSetupControl.onTimerEvent
        (mapSetup as CMapSetupControl).appendStartPoints(fieldPtrOf(this, "startPoints"), this.startPointCount);
        return 1;
    }

    // Original: sub_404bf0 at 0x404bf0
    getFactoryId() {
        return FACTORY_ID.MAP_START_POINT_CHUNK;
    }

    // Original: sub_403f30 at 0x403f30
    // Copies `count` start points from srcPoints.
    /** Constructor (CMapStartPointChunkControl). */
    initMapStartPointChunkControl(srcPoints: ElemPtr, count: number): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CMapStartPointChunkControl);
        const byteCount = int16(count) << 2;
        // srcPoints points into the map setup control's start-point array.
        // Original bug: the original can overflow startPoints here (no clamp: count > 30 overwrites startPointCount
        // and memory past the object); the port's memmove has no memory past the object, so the overwrite is not
        // reproduced.
        memmove(fieldPtrOf(this, "startPoints"), srcPoints, byteCount);
        this.startPointCount = int16(count);
        return this;
    }

    // Original: sub_403f72 at 0x403f72
    // startPoints is not initialised.
    /** Default constructor (CMapStartPointChunkControl). */
    initMapStartPointChunkControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CMapStartPointChunkControl);
        this.startPointCount = 0;
        return this;
    }
}
