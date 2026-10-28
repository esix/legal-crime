// The game's "is the key down" test on GetKeyState (the virtual-key codes are in runtime/winsdk.ts).
// <imports>
import { int16 } from "../runtime/mem.ts";
import { GetKeyState } from "../runtime/win32.ts";
// </imports>

/**
 * True while the key is down: GetKeyState's SHORT result has its high bit set. The original sign-extends the
 * result and tests the upper half of the register, which is what (int16(state) >>> 16) !== 0 reproduces.
 */
export function isKeyDown(vk: number): boolean {
    return (int16(GetKeyState(vk)) >>> 16) !== 0;
}
