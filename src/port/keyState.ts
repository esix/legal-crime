// The modifier keys the game polls with GetKeyState, and its "is the key down" test.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { GetKeyState } from "../runtime/win32.ts";
// </imports>

// Virtual-key codes (winuser.h).
export const VK_SHIFT = 0x10;
export const VK_CONTROL = 0x11;

/**
 * True while the key is down: GetKeyState's SHORT result has its high bit set. The original sign-extends the
 * result and tests the upper half of the register, which is what (int16(state) >>> 16) !== 0 reproduces.
 */
export function isKeyDown(vk: number): boolean {
    return (int16(GetKeyState(vk)) >>> 16) !== 0;
}
