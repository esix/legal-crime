// A game time in minutes as a 32-bit unsigned value, held as a nested object (CWorld.gameTime, the start and end
// times of the timed commands, CScheduledEvent, CCollectorRecord, ...); the original also uses it once for a delay
// (CResidentialBuilding). Time arithmetic on plain values is in gameTime.ts. (The reference tree calls this class
// CPtr.)
// Original: size 0x4, no vtable.

// CGameTimeValue has no vtable; its member functions are methods of this class (create one with new CGameTimeValue()).
export class CGameTimeValue {
    value = 0;   // +0x00 uint32

    // Original: sub_402cb0 at 0x402cb0
    /** Stores value as an unsigned 32-bit value. */
    setValue(value: number) {
        this.value = value >>> 0;
    }

    // Original: sub_403430 at 0x403430
    /** Returns the stored 32-bit value. */
    getValue() {
        return this.value;
    }

    // Original: sub_4208f0 at 0x4208f0
    /** Sets the stored value to 0; returns this. */
    clearValue() {
        this.value = 0;
        return this;
    }
}
