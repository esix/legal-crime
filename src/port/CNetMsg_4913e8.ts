// CNetMsg_4913e8 — vtable 0x4913e8, base CNetMsgBase (0x491370), size 0x18 (docs/specs/structs/Network.md
// §CNetMsg_4913e8; _layouts.json "CNetMsg_4913e8"). Built by the episode loader sub_4670a5 (ctor call @0x467cbb).
// Slots +0x0 sub_463cd8, +0x4 sub_463db8, +0x8 sub_4635e0.
// Overlap groups (Network.md): +0x8 dword = {lo16 +0x8, hi16 +0xa}; +0xc dword = {lo16 +0xc, hi16 +0xe}.
// <imports>
import { hi16s, lo16s } from "../runtime/mem.js";
import { CNetMsgBase, setClass } from "./classes.ts";
// </imports>

// vtable 0x4913e8
export class CNetMsg_4913e8 extends CNetMsgBase {
    // Original: sub_463cd8 at 0x463cd8
    // Vtable slot +0x0 (0x4913e8). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world.
    // Walks world list 0; counts objects with vt+0x0 == 0, vt+0x78 == this+0x4, vt+0x190 == this+0x10 (or
    // vt+0x190 != 0 and this+0x10 == 6) whose packed vt+0x60 position lies inside the box
    // [lo16(+0x8)..lo16(+0xc)] x [hi16(+0x8)..hi16(+0xc)] (signed words). Returns 1 once the count reaches
    // word +0x14, else 0.
    isEpisodeEndMet(world: any): any {
      let count: any = 0;
      // (ret 4: pops only the 0 pushed at 0x463ced). The dwords 4 and 0 (pushed at 0x463ceb/0x463ce9) stay on the
      // stack and are the stack args of the list call [edx] at 0x463cfd (§7a stack-sharing).
      const objList = world.getCategoryList(0);
      let obj: any = objList.seek(4, 0);
      if (obj === 0) {
        return 0;
      }
      do {
        const pos = obj.getPosition();
        if (obj.getKind() === 0) {
          if (obj.getOwner() === this.player) {
            let pass: any = 0;
            if (obj.getIllegalKind() === this.illegalKind) {
              pass = 1;
            } else {
              if (obj.getIllegalKind() !== 0) {
                if (this.illegalKind === 0x6) {
                  pass = 1;
                }
              }
            }
            if (pass) {
              if (!(lo16s(this.boxMin) > lo16s(pos))) {
                if (!(lo16s(this.boxMax) < lo16s(pos))) {
                  if (!(hi16s(this.boxMin) > hi16s(pos))) {
                    if (!(hi16s(this.boxMax) < hi16s(pos))) {
                      count = ((count + 1) << 16) >> 16;
                      if (!(this.requiredCount > count)) {
                        return 0x1;
                      }
                    }
                  }
                }
              }
            }
          }
        }
        obj = objList.seek(5, 0);
      } while (obj !== 0);
      return 0;                                         // jmp 0x463d05 -> xor eax, eax
    }

    // Original: sub_463db8 at 0x463db8
    // Vtable slot +0x4 (0x4913e8). __thiscall (ecx = this), 1 stack slot (ret 4). Returns this+0x4 == s0.
    isVictoryFor(player: any): any {
      if (this.player === player) {
        return 0x1;                                     // ret 0x4 with eax = 1
      }
      return 0;
    }

    // Original: sub_463ca0 at 0x463ca0
    // Ctor. __thiscall (ecx = this), 5 stack slots (ret 0x14): s0 -> +0x4, s1 -> +0x8, s2 -> +0xc, s3 -> +0x10,
    // low word of s4 -> +0x14.
    /** Constructor (CNetMsg_4913e8). */
    initNetMsg4913e8(ownerPlayer: any, minCorner: any, maxCorner: any, kind: any, required: any): any {
      this.initNetMsgBase();                                  // preserves ecx, edx
      setClass(this, CNetMsg_4913e8);
      this.player = ownerPlayer;
      // (s0 is a player object pointer: sub_467050 result @0x467cb8; compared with vt+0x78 owner in sub_463cd8)
      this.boxMin = minCorner | 0;
      this.boxMax = maxCorner | 0;
      this.illegalKind = kind | 0;
      this.requiredCount = (required << 16) >> 16;
      return this;
    }
}
