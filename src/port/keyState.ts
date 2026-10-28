// The modifier keys the game polls with GetKeyState, and its "is the key down" test.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { GetKeyState } from "../runtime/win32.ts";
// </imports>

// Virtual-key codes: the full set the game uses, KEY_EXTENDED_FLAG included, is in runtime/winsdk.ts; the two
// modifiers are re-exported here for their users.
export { VK_CONTROL, VK_SHIFT } from "../runtime/winsdk.ts";

/**
 * True while the key is down: GetKeyState's SHORT result has its high bit set. The original sign-extends the
 * result and tests the upper half of the register, which is what (int16(state) >>> 16) !== 0 reproduces.
 */
export function isKeyDown(vk: number): boolean {
    return (int16(GetKeyState(vk)) >>> 16) !== 0;
}
