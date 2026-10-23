// CAllyWindowIcon — vtable 0x48e228, size 0x18 (docs/specs/structs/Network.md §CAllyWindowIcon).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 0. +0x8 = object pointer (sub_45b736 calls its vtable +0x74),
// +0xc = object pointer (ecx of sub_43aef0), +0x10 = 0x190, +0x14 = 0x12c.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CAIPlayer, CWorld } from "./classes.ts";

// vtable 0x48e228
export class CAllyWindowIcon extends CRefItem {
    // Original: sub_45c210 at 0x45c210
    // Deleting dtor (vtable 0x48e228 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: number) {
        setClass(this, CAllyWindowIcon);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_45b736 at 0x45b736
    // __thiscall (ecx = this), plain ret. Iterates the collection returned by sub_43aef0(+0xc, 2) (iterator vtable
    // slot 0: first with (4, 0), next with (5, 0)) looking for the object +0x8; if found returns its vtable +0x74
    // result, else 0.
    /** Returns the player's name if the player is still in the world's player list, else 0. */
    getPlayerNameIfPresent() {
      if (this.player === 0) {
        return 0;
      }
      // call sub_43aef0. sub_43aef0 pops one slot
      // (ret 4); the leftover pushes 4, 0 (@0x45b746, @0x45b744) are the arguments of the next call (stack sharing,
      // _abi.md §8).
      const list = this.world.getCategoryList(2);
      let item = list.seek(4, 0);
      if (item !== 0 && this.player !== item) {
        do {
          item = list.seek(5, 0);
        } while (item !== 0 && this.player !== item);
      }
      const owner = this.player;
      if (owner !== item) {
        return 0;
      }
      return owner.getName();
    }

    // Original: sub_45c240 at 0x45c240
    // __thiscall (ecx = this), 2 stack slots (ret 8): +0x10 = s0, +0x14 = s1. eax = s1 on return.
    /** Sets the alliance-window icon position (+0x10 x, +0x14 y); returns y. */
    setIconPosition(x: number, y: number) {
      this.iconX = x | 0;
      this.iconY = y | 0;
      return y;
    }

    // Original: sub_45c260 at 0x45c260
    // __thiscall (ecx = this), plain ret. Returns +0x14.
    /** Returns the icon's y position (+0x14). */
    getIconY() {
      return this.iconY;
    }

    // Original: sub_45c280 at 0x45c280
    // __thiscall (ecx = this), plain ret. Returns +0x10.
    /** Returns the icon's x position (+0x10). */
    getIconX() {
      return this.iconX;
    }

    // Original: sub_45b700 at 0x45b700
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 -> +0x8, s1 -> +0xc.
    /** Constructor (CAllyWindowIcon). */
    initAllyWindowIcon(playerObj: CAIPlayer, worldObj: CWorld): any {
      this.initRefItem(0);
      setClass(this, CAllyWindowIcon);
      // +0x8 = [ebp+0x8]; +0xc = [ebp+0xc]. Both are object pointers (sub_45b736 dereferences
      // them as `this` of sub_43aef0 and of a virtual call), kept as references.
      this.player = playerObj;
      this.world = worldObj;
      this.iconX = 0x190;
      this.iconY = 0x12c;
      return this;
    }
}

