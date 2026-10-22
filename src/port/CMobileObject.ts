// CMobileObject — vtable 0x4809c0, base CMapObject (0x48b768), size 0x3c inferred (Mobiles.md §1/§2, Q1).
// Own fields: hostObject (+0x28) (ptr host CMapObject), mobileCellPos (+0x2c) (i32 packed pos: lo16 = x, hi16 = y; G1),
// auxValue (+0x30) (i32; G3: ctor writes both halves as int16), stepCountdown (+0x34) (i16 countdown), animFrame (+0x38) (i32 frame).
// Strict port of: sub_423f80, sub_423fd0, sub_424040, sub_424080, sub_4240b0, sub_424100, sub_424120,
// sub_424140, sub_424180, sub_4241a0, sub_4241c0, sub_4241d0, sub_4241f0, sub_424210, sub_424230,
// sub_424250, sub_4395c0, sub_439620, sub_439690, sub_439710, sub_439764, sub_4397b4.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { hi16s, idiv32, irem32, lo16s, lo16u, localRef, rd16s, setHi16, setLo16, wr32 } from "../runtime/mem.js";
import { CMapObject, CPtr, randomBelow, setClass } from "./classes.ts";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x4809c0
export class CMobileObject extends CMapObject {
    // Original: sub_423fd0 at 0x423fd0
    // vtable slot +0xc. ecx param per §7a Q1 (unread). Returns 2.
    getPlacementKind(): any {
      return 2;                                       // 0x423fd3: mov eax, 0x2; 0x423fd9: ret
    }

    // Original: sub_424040 at 0x424040
    // vtable slot +0x7c. ecx param per §7a Q1 (unread); s0 unread; ret 4. Returns 0.
    isDistantFromCell(cellPos: any): any {
      return 0;                                       // 0x424043: xor eax, eax; 0x424046: ret 0x4
    }

    // Original: sub_424080 at 0x424080
    // vtable slot +0x8c. Forwards to the host's slot +0x8c and returns its eax.
    getParentBlock(): any {
      const hostObj = this.hostObject;                    // 0x424087..0x42408a: mov eax, [ebp-4]; mov ecx, [eax+0x28]
      return hostObj.getParentBlock();                   // 0x42408d..0x42408f: mov eax, [ecx]; call [eax+0x8c]; 0x424098: ret
    }

    // Original: sub_4240b0 at 0x4240b0
    // vtable slot +0x94. ecx param per §7a Q1 (unread). Returns 1.
    isMobileObject(): any {
      return 1;                                       // 0x4240b3: mov eax, 0x1; 0x4240b9: ret
    }

    // Original: sub_424100 at 0x424100
    // vtable slot +0xd4. Calls this->vt[0x11c]() and returns its eax.
    shouldFlashOnMinimap(): any {
      return this.isUnderAttack();                  // 0x42410a..0x42410c: mov eax, [ecx]; call [eax+0x11c]; 0x424115: ret
    }

    // Original: sub_424120 at 0x424120
    // vtable slot +0x12c (GetHost). Returns hostObject (+0x28).
    /** Returns the map object the mobile currently stands in or rides in (+0x28). */
    getHostObject(): any {
      return this.hostObject;                         // 0x424127..0x42412a: mov eax, [ebp-4]; mov eax, [eax+0x28]; 0x424130: ret
    }

    // Original: sub_424140 at 0x424140
    // vtable slot +0x130 (SetHost). ecx = this, s0 = host; ret 4. eax = s0 at return.
    /** Sets the map object the mobile stands in or rides in (+0x28). */
    setHostObject(host: any): any {
      this.hostObject = host;                          // 0x42414a..0x42414d: mov ecx, [ebp-4]; mov [ecx+0x28], eax
      return host;                                     // 0x424150..0x424153: ret 0x4 (eax unchanged)
    }

    // Original: sub_424180 at 0x424180
    // vtable slot +0x138. ecx = this, s0 = value; ret 4. Stores the dword auxValue (+0x30) (G3 widest access); eax = s0.
    /** Setter for the unknown dword field +0x30; no known callers. */
    setAuxValue30(value: any): any {
      const newValue = value | 0;                             // 0x424187: mov eax, [ebp+8]
      this.auxValue = newValue;                          // 0x42418a..0x42418d: mov ecx, [ebp-4]; mov [ecx+0x30], eax
      return newValue;                                     // 0x424190..0x424193: ret 0x4 (eax unchanged)
    }

    // Original: sub_4241a0 at 0x4241a0
    // vtable slot +0x13c. Returns the dword auxValue (+0x30).
    /** Getter for the unknown dword field +0x30; no known callers. */
    getAuxValue30(): any {
      return this.auxValue;                         // 0x4241a7..0x4241aa: mov eax, [ebp-4]; mov eax, [eax+0x30]; 0x4241b0: ret
    }

    // Original: sub_4241c0 at 0x4241c0
    // vtable slot +0x144. ecx param per §7a Q1 (unread); s0, s1 unread; ret 8. Returns 2.
    /** Classifies a cell for movement: 1 target reachable, 2 road, 0 blocked (base returns 2). */
    classifyMoveTarget(cell: any, checkEnterable: any): any {
      return 2;                                       // 0x4241c3: mov eax, 0x2; 0x4241c9: ret 0x8
    }

    // Original: sub_4241d0 at 0x4241d0
    // vtable slot +0x14c. Loads only ax = word stepCountdown (+0x34).
    /** Returns the movement step countdown (+0x34). */
    getStepCountdown(): any {
      // 0x4241d7..0x4241da: mov eax, [ebp-4]; mov ax, word [eax+0x34]
      // UNVERIFIED: only ax is written; the upper 16 bits of eax are the upper half of the `this` pointer
      // (unrepresentable). _abi.json says returns "eax"; the int16 field value is returned.
      return this.stepCountdown;                         // 0x4241e1: ret
    }

    // Original: sub_4241f0 at 0x4241f0
    // vtable slot +0x154. ecx param per §7a Q1 (unread); s0, s1 = int32* out-params (refs, §4); s2 unread; ret 0xc.
    /** Writes the pixel offset of the in-progress step into outDx/outDy. */
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      const zero = 0;                                  // 0x4241f3: xor eax, eax
      outDx.set(zero);                                    // 0x4241f5..0x4241f8: mov ecx, [ebp+8]; mov [ecx], eax
      outDy.set(zero);                                    // 0x4241fa..0x4241fd: mov ecx, [ebp+0xc]; mov [ecx], eax
      return zero;                                     // 0x424200: ret 0xc
    }

    // Original: sub_424210 at 0x424210
    // vtable slot +0x158. ecx param per §7a Q1 (unread). Returns 0.
    /** Animation class of the current state (e.g. 1 walking, 3 dying); base returns 0. */
    getAnimationKind(): any {
      return 0;                                       // 0x424213: xor eax, eax; 0x424216: ret
    }

    // Original: sub_424230 at 0x424230
    // vtable slot +0x60 (GetPos). Returns the packed dword mobileCellPos (+0x2c).
    getPosition(): any {
      return this.mobileCellPos;                         // 0x424237..0x42423a: mov eax, [ebp-4]; mov eax, [eax+0x2c]; 0x424240: ret
    }

    // Original: sub_424250 at 0x424250
    // vtable slot +0x134 (SetPos). ecx = this, s0 = packed pos; ret 4. eax = s0 at return.
    /** Stores the packed {x,y} map cell position (+0x2c). */
    setCellPosition(packedPos: any): any {
      const cellPos = packedPos | 0;                             // 0x424257: mov eax, [ebp+8]
      this.mobileCellPos = cellPos;                          // 0x42425a..0x42425d: mov ecx, [ebp-4]; mov [ecx+0x2c], eax
      return cellPos;                                     // 0x424260..0x424263: ret 0x4 (eax unchanged)
    }

    // Original: sub_4395c0 at 0x4395c0
    // vtable slot +0x24. ecx = this; plain ret. Schedules this object (sub_43af10 code 5) at world time
    // + (int16)sub_43b187(0x3c). Returns sub_43af10's eax.
    onAddedToWorld(): any {
      const gameTimePtr = new CPtr();             // [ebp-0xc] stack CPtr (decision X2 / X3)
      const wakeTimePtr = new CPtr();             // [ebp-0x8] stack CPtr
      super.onAddedToWorld();                                // 0x4395c9..0x4395cb: mov ecx, ebx; call 0x438630
      // 0x4395d0..0x4395dc: lea eax,[ebp-0xc]; push eax; lea eax,[ebx+8]; mov ecx,[eax] (world);
      // mov [ebp-4], eax; call 0x43c150 (ret 4, consumes the pushed &var_c)
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();                // 0x4395e1..0x4395e3: mov ecx, eax; call 0x403430
      // 0x4395e8: push eax (eax_2 stays on the stack until the pop at 0x4395fe)
      const baseInterval = getBaseTimeInterval();                     // 0x4395e9: call 0x416790
      // 0x4395ee..0x4395f4: push eax; mov eax,[ebp-4]; mov ecx,[eax] (world, not read per _abi.json); call 0x43b187 (ret 4)
      const jitter = randomBelow(baseInterval);
      const jitter16 = lo16s(jitter);                     // 0x4395f9..0x4395fb: mov ecx, eax; movsx ecx, cx
      const wakeTime = (now + jitter16) | 0;              // 0x4395fe..0x4395ff: pop eax (eax_2); add eax, ecx
      // 0x439601..0x439605: push eax; lea ecx,[ebp-8]; call 0x402cb0 (ret 4); 0x43960a: push dword [eax]
      const wakeValue = wakeTimePtr.setValue(wakeTime).value;
      // 0x43960c..0x439614: push 0x5; push ebx; mov eax,[ebp-4]; mov ecx,[eax] (world); call 0x43af10 (ret 0xc)
      return this.world.scheduleEvent(this, 5, wakeValue);   // 0x439619..0x43961d: eax = its result; ret
    }

    // Original: sub_439620 at 0x439620
    // vtable slot +0x2c. ecx = this, s0 = code (read as a word); ret 4. Returns 1.
    onTimerEvent(eventCode: any): any {
      const gameTimePtr = new CPtr();             // [ebp-0xc] stack CPtr (decision X2 / X3)
      const delayPtr = new CPtr();             // [ebp-0x8] stack CPtr
      const wakeTimePtr = new CPtr();             // [ebp-0x4] stack CPtr
      // 0x439629..0x439632: mov eax, 5; cmp word [ebp+8], ax; jne 0x439682
      if (lo16u(eventCode) === 5) {
        // 0x439634..0x43963d: mov ecx, ebx; mov edx,[ebx]; call [edx+0x54]; test eax, eax; je 0x439682
        if (this.isAlive() !== 0) {
          this.scanSurroundings();                      // 0x43963f..0x439643: mov ecx, ebx; mov eax,[ebx]; call [eax+0x5c]
          const baseInterval = getBaseTimeInterval();                 // 0x439646: call 0x416790
          // 0x43964b..0x43964f: push eax; lea ecx,[ebp-8]; call 0x402cb0 (ret 4)
          // 0x439654: push dword [eax] (stays as sub_402d20's 2nd cdecl slot)
          const delay = delayPtr.setValue(baseInterval).field_0x0;
          // 0x439656..0x43965d: lea eax,[ebp-0xc]; push eax; mov ecx,[ebx+8]; call 0x43c150 (ret 4)
          // 0x439662: push dword [eax]
          const s0b = this.world.copyGameTimeTo(gameTimePtr).field_0x0;
          const wakeTime = addGameTime(s0b, delay);          // 0x439664..0x439669: call 0x402d20; add esp, 0x8
          // 0x43966c..0x439670: push eax; lea ecx,[ebp-4]; call 0x402cb0 (ret 4); 0x439675: push dword [eax]
          const wakeValue = wakeTimePtr.setValue(wakeTime).field_0x0;
          // 0x439677..0x43967d: push 0x5; push ebx; mov ecx,[ebx+8]; call 0x43af10 (ret 0xc)
          this.world.scheduleEvent(this, 5, wakeValue);
        }
      }
      return 1;                                       // 0x439682: mov eax, 0x1; 0x43968b: ret 0x4
    }

    // Original: sub_439690 at 0x439690
    // vtable slot +0x140. ecx = this, s0 = direction (read as movsx word), s1 unread; ret 8.
    // Detaches from the host, steps mobileCellPos (+0x2c) by the direction table, attaches to the map object at the new
    // position. Returns 0x3c.
    /** Moves one cell in direction 0..3, re-attaching to the new host; sets step timer. */
    stepInDirection(direction: any, unused: any): any {
      // [ebp-0x10..ebp-0x1]: local copy of the 4 read-only dwords at 0x48b758..0x48b764 (raw frame bytes, §12b);
      // byte offset k of `frame` is [ebp-0x10+k].
      const frame = new Uint8Array(0x10);
      // 0x439699..0x4396a7: edx = [0x48b75c]; eax = [0x48b758]; [ebp-0x10] = eax; [ebp-0xc] = edx
      wr32(frame, 0x0, ro_u32(0x48b758));
      wr32(frame, 0x4, ro_u32(0x48b75c));
      // 0x4396aa..0x4396b8: edx = [0x48b764]; eax = [0x48b760]; [ebp-0x8] = eax; [ebp-0x4] = edx
      wr32(frame, 0x8, ro_u32(0x48b760));
      wr32(frame, 0xc, ro_u32(0x48b764));
      // 0x4396bb..0x4396c1: push ebx; mov ecx,[ebx+0x28]; mov eax,[ecx]; call [eax+0x84] (detach from host)
      const host = this.hostObject;
      host.removeOccupant(this);
      const dirOffset = (lo16s(direction) + lo16s(direction)) | 0;      // 0x4396c7..0x4396cb: movsx eax, word [ebp+8]; add eax, eax
      // UNVERIFIED: for lo16s(s0) outside 0..3 the original reads past the local copy (saved registers / other
      // frame bytes); not representable — rd16s below throws on such an out-of-range offset.
      const stepX = rd16s(frame, 0x8 + dirOffset);           // 0x4396cd: mov cx, word [ebp+eax-0x8]
      this.mobileCellPos = setLo16(this.mobileCellPos, lo16s(this.mobileCellPos) + stepX); // 0x4396d2: add word [ebx+0x2c], cx
      const stepY = rd16s(frame, 0x0 + dirOffset);           // 0x4396d6: mov ax, word [ebp+eax-0x10]
      this.mobileCellPos = setHi16(this.mobileCellPos, hi16s(this.mobileCellPos) + stepY); // 0x4396db: add word [ebx+0x2e], ax
      // 0x4396df..0x4396e5: push dword [ebx+0x2c]; mov ecx,[ebx+8]; call 0x43ab00 (ret 4)
      const cellObjectId = this.world.getCellObjectId(this.mobileCellPos);
      // 0x4396ea..0x4396f0: push eax; mov ecx,[ebx+8]; mov eax,[ecx]; call [eax+0x4]
      const world = this.world;
      const newHost = world.getObjectById(cellObjectId);
      this.hostObject = newHost;                         // 0x4396f3: mov [ebx+0x28], eax
      // 0x4396f6..0x4396fb: push ebx; mov ecx, eax; mov eax,[eax]; call [eax+0x80] (attach to new host)
      newHost.addOccupant(this);
      return 0x3c;                                    // 0x439701: mov eax, 0x3c; 0x43970a: ret 0x8
    }

    // Original: sub_439710 at 0x439710
    // vtable slot +0xb4. ecx = this, s0 = CTile set (ecx of sub_437780/sub_437910), s1 = x, s2 = y, s3 unread; ret 0x10.
    // Draws sprite 0xad2 with frame selectionMarkerFrame (+0x24) and advances the frame until the last one.
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any {
      if (this.selected !== 0) {                     // 0x439717..0x43971b: cmp dword [ebx+0x10], 0; je 0x43975d
        // 0x43971d..0x439729: mov ecx, ebx; mov eax,[ebx]; call [eax+0xdc]; test eax, eax; je 0x43975d
        if (this.isVisible() !== 0) {
          // 0x43972b..0x439741: lea eax,[ebx+0x24]; push dword [eax]; push [ebp+0x10]; push [ebp+0xc]; push 0xad2;
          // mov ecx,[ebp+8]; mov [ebp-4], eax; call 0x437780 (ret 0x10)
          tileDrawer.drawSprite(0xad2, x, y, this.selectionMarkerFrame);
          // 0x439746..0x439753: push 0xad2; mov ecx,[ebp+8]; call 0x437910 (ret 4); dec eax
          const lastFrame = (tileDrawer.getTileFrameCount(0xad2) - 1) | 0;
          // 0x439754..0x439759: mov ecx,[ebp-4]; cmp eax, [ecx]; jle 0x43975d (signed)
          if (lastFrame > this.selectionMarkerFrame) {
            this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0; // 0x43975b: inc dword [ecx]
          }
        }
      }
      // 0x43975d..0x439761: pop ebx; ret 0x10
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_439764 at 0x439764
    // vtable slot +0x150 (tick). ecx = this, s0 = CTile set (ecx of sub_437910), s1 = force flag; ret 8.
    // Decrements the countdown stepCountdown (+0x34) while > 0 and advances the animation frame animFrame (+0x38).
    /** Per-tick update: decrements step countdown and advances the animation frame. */
    advanceAnimation(tileSet: any, force: any): any {
      if (this.stepCountdown > 0) {                       // 0x43976b..0x439770: cmp word [ebx+0x34], 0; jle 0x439776 (signed)
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16; // 0x439772: dec word [ebx+0x34]
      }
      // 0x439776..0x43977a: mov ecx, ebx; mov edx,[ebx]; call [edx+0x68]
      const spriteId = lo16s(this.getSpriteId());       // 0x43977d..0x43977f: mov esi, eax; movsx esi, si
      // 0x439782..0x439786: mov ecx, ebx; mov edx,[ebx]; call [edx+0x158]
      let result: any = this.getAnimationKind();
      // 0x43978c..0x439795: test ax, ax; jns 0x439797; cmp dword [ebp+0xc], 0; je 0x4397ae
      if (lo16s(result) >= 0 || force !== 0) {
        const nextFrame = (this.animFrame + 1) | 0;       // 0x439797..0x43979b: mov eax,[ebx+0x38]; inc eax; push eax
        // 0x43979c..0x4397a0: push esi; mov ecx,[ebp+8]; call 0x437910 (ret 4)
        const frameCount = tileSet.getTileFrameCount(spriteId);              // 0x4397a5: mov ecx, eax
        // 0x4397a7..0x4397a9: pop eax; cdq; idiv ecx (signed, truncating)
        result = idiv32(nextFrame, frameCount, 0x4397a9);
        this.animFrame = irem32(nextFrame, frameCount, 0x4397a9); // 0x4397ab: mov [ebx+0x38], edx
      }
      return result;                                     // 0x4397ae..0x4397b1: pop esi; pop ebx; pop ebp; ret 0x8
    }

    // Original: sub_4397b4 at 0x4397b4
    // vtable slot +0x148 (draw). ecx = this, s0 = CTile set (ecx of sub_437780), s1 = x, s2 = y, s3 unread; ret 0x10.
    // Stack sharing (_abi.md §8, call 0x439800): the pushes at 0x4397e3/0x4397ec/0x4397f3 stay on the stack across
    // the vt[0x68] call (no stack slots) and become sub_437780's s3/s2/s1; the cwde'd vt[0x68] result is its s0.
    /** Draws the mobile's sprite at screen x,y with its movement offset. */
    drawMobile(tileSet: any, x: any, y: any, animate: any): any {
      // [ebp-0x8], [ebp-0x4]: out-params of slot +0x154, never read before it writes them. sub_4397b4 is slot +0x148 only
      // of vtables 0x480858 / 0x4809c0 (+0x154 = sub_4241f0: writes 0 to both at 0x4241f8 / 0x4241fd) and 0x48d928
      // (+0x154 = sub_445a10: every path, jump table 0x48d8ec cases and 0x445b1d default, stores [s0] and [s1]).
      // The original's stack garbage is therefore never observed; the JS initial 0 is irrelevant.
      const offsetX = localRef(0);
      const offsetY = localRef(0);
      const arg_y = (y + -0x8) | 0;                  // 0x4397bd: add dword [ebp+0x10], -0x8
      // 0x4397c1..0x4397cf: push 0; lea eax,[ebp-4]; push eax; lea eax,[ebp-8]; push eax; mov ecx, ebx;
      // mov eax,[ebx]; call [eax+0x154] (ret 0xc)
      this.getDrawOffset(offsetX, offsetY, 0);
      // 0x4397d5..0x4397e1: mov ecx, ebx; mov eax,[ebx]; call [eax+0xdc]; test eax, eax; je 0x439805
      const visible = this.isVisible();
      if (visible === 0) {
        return visible;                                 // 0x439805..0x439809: pop ebx; ret 0x10 (eax = 0)
      }
      const p3 = this.animFrame;                      // 0x4397e3: push dword [ebx+0x38]
      const p2 = (arg_y + offsetY.get()) | 0;           // 0x4397e6..0x4397ec: mov eax,[ebp+0x10]; add eax,[ebp-4]; push eax
      const p1 = (x + offsetX.get()) | 0;              // 0x4397ed..0x4397f3: mov eax,[ebp+0xc]; add eax,[ebp-8]; push eax
      // 0x4397f4..0x4397f8: mov ecx, ebx; mov eax,[ebx]; call [eax+0x68] (no stack slots)
      const p0 = lo16s(this.getSpriteId());        // 0x4397fb..0x4397fc: cwde; push eax
      // 0x4397fd..0x439800: mov ecx,[ebp+8]; call 0x437780 (ret 0x10)
      return tileSet.drawSprite(p0, p1, p2, p3);          // 0x439805..0x439809: eax = its result; ret 0x10
    }

    // Original: sub_423f80 at 0x423f80
    // CMobileObject ctor. ABI: ecx = this, s0 = world (to CMapObject ctor), s1 = host; ret 8; returns this.
    /** Constructor (CMobileObject). */
    initMobileObject(world: any, host: any): any {
      this.initMapObject(world);                            // 0x423f86..0x423f8b: push [ebp+8]; mov ecx, ebx; call 0x438560 (CMapObject ctor)
      this.hostObject = host;                            // 0x423f90..0x423f93: mov eax, [ebp+0xc]; mov [ebx+0x28], eax
      this.stepCountdown = 0;                             // 0x423f96..0x423f98: xor eax, eax; mov word [ebx+0x34], ax
      setClass(this, CMobileObject);                         // 0x423f9c: mov dword [ebx], 0x4809c0
      this.auxValue = setLo16(this.auxValue, 0);    // 0x423fa2: mov word [ebx+0x30], ax (G3 low half)
      this.auxValue = setHi16(this.auxValue, 0);    // 0x423fa6: mov word [ebx+0x32], ax (G3 high half)
      this.animFrame = 0;                             // 0x423faa: mov dword [ebx+0x38], eax
      return this;                                     // 0x423fad..0x423fb1: mov eax, ebx; ret 8
    }




}
