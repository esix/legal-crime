// CCommand — vtable 0x483830, base CFactoryObject 0x475f30, abstract, fields +0x10..+0x27
// (ControlsCommands.md §3, §3.1, §3.1.1). Plus a few CCommandEx_480b1c / CCommandEx slots that sit
// next to it in the image (sub_424280, sub_4242d0, sub_4242f0).
// +0x10 u16 issuing player id; +0x14 / +0x18 heap int16 lists (counts +0x20 / +0x22);
// +0x1c heap int32 list (count +0x24). The heap lists are raw `operator new` buffers:
// Int16Array / Int32Array, accessed only at that width.
// <imports>
import { ro_f32 } from "../runtime/image.js";
import { localRef, ref, setLo16 } from "../runtime/mem.js";
import { fromDouble, toFloat32 } from "../runtime/x87.js";
import { CFactoryObject, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483830
export class CCommand extends CFactoryObject {
    // Original: sub_424280 at 0x424280
    // vtable slot +0x64; no inputs; plain `ret` (0x424286). ecx param per §7a Q1 (vtable slot; unused).
    executesImmediately(): any {
      return 0;                               // 0x424283: xor eax, eax
    }

    // Original: sub_4242d0 at 0x4242d0
    // vtable slot +0x80; stdcall-like (float* out), `ret 4` (0x4242df). ecx param per §7a Q1 (unused).
    // arg2 is a float out-param ref; the original returns that same pointer.
    /** Writes elapsed fraction (now-start)/(end-start) to out float; base writes -1.0. */
    getProgress(outProgress: any): any {
      const st0 = fromDouble(ro_f32(0x480854)); // 0x4242d3: fld dword [0x480854] (read-only float32 -1.0, _globals.md)
      outProgress.set(toFloat32(st0));               // 0x4242d9..0x4242dc: eax = [ebp+8]; fstp dword [eax]
      return outProgress;                            // eax = [ebp+8]
    }

    // Original: sub_4242f0 at 0x4242f0
    // vtable slot +0x84 (SetPlayerId); thiscall (this, int16 id), `ret 4` (0x424305).
    // Returns ax only (the word argument); the upper 16 bits of eax are the caller's stale eax
    // (0x4242f3 `push eax` does not change it) — a caller that uses them needs an UNVERIFIED note there.
    /** Stores the issuing player's id (word at +0x10). */
    setIssuingPlayerId(playerId: any): any {
      const id16 = playerId & 0xffff;               // 0x4242f7: mov ax, word [ebp+8]
      this.issuingPlayerId = id16;                   // 0x4242fb..0x4242fe: ecx = this; mov word [ecx+0x10], ax (u16)
      return id16;                              // ax-only result
    }

    // Original: sub_426b11 at 0x426b11
    // vtable slot +0x70 (FreeBuffers); fastcall (ecx = this), plain `ret` (0x426b49).
    // The pointers are not cleared after the free (ControlsCommands.md Q9: they stay dangling).
    /** Frees the actor-id, target-id and param heap buffers (pointers left dangling). */
    freeArgLists(): any {
      let ptr: any = this.actorIds;              // 0x426b17: eax = [ebx+0x14]
      if (ptr) {                              // 0x426b1a..0x426b1c: test eax, eax; je 0x426b27
        ptr = crtOperatorDelete(ptr);                // 0x426b1e..0x426b24: push eax; call sub_46af0c (operator delete); add esp, 4
      }
      ptr = this.targetIds;                  // 0x426b27: eax = [ebx+0x18]
      if (ptr) {                              // 0x426b2a..0x426b2c: test eax, eax; je 0x426b37
        ptr = crtOperatorDelete(ptr);                // 0x426b2e..0x426b34
      }
      ptr = this.params;                  // 0x426b37: eax = [ebx+0x1c]
      if (ptr) {                              // 0x426b3a..0x426b3c: test eax, eax; je 0x426b47
        // 0x426b3e..0x426b44. UNVERIFIED: the original eax here is operator delete's leftover (p - 4,
        // crt.js sub_46af0c note); the shim returns undefined. No caller of this path reads it
        // (sub_426af5's callers overwrite eax with `mov eax, ebx`).
        ptr = crtOperatorDelete(ptr);
      }
      return ptr;                             // 0x426b47..0x426b49
    }

    // Original: sub_426b50 at 0x426b50
    // vtable slot +0x4c (Write); thiscall (this, CGameOutput* stream), `ret 4` (0x426be3).
    // Stream slots (ControlsCommands.md "Stream interfaces"): +0x0c int16 writer, +0x10 int32 writer.
    // eax at return is the result of the last stream call.
    writeToStream(stream: any): any {
      let result: any;
      // 0x426b5f..0x426b6b: movzx eax, word [this+0x10]; push eax; ecx = esi; call [vt+0x10]
      result = stream.writeInt32(this.issuingPlayerId & 0xffff);
      if (this.actorIds !== 0) {          // 0x426b6e..0x426b75: cmp dword [eax+0x14], 0; je 0x426bb0
        const count = this.actorCount;         // 0x426b77: di = word [eax+0x20]
        // 0x426b7b..0x426b80: push edi (stream +0x0c reads only the low word: `movsx word` 0x405457); call [vt+0xc]
        result = stream.writeInt16(count);
        let i: any = 0;                           // 0x426b83: xor ebx, ebx
        if (count > i) {                        // 0x426b85..0x426b88: cmp di, bx; jle 0x426bb9 (signed)
          // 0x426b8a..0x426b90: [ebp-0xc] = &this->actorIds (+0x14) (buffer pointer re-read every iteration)
          for (;;) {
            // 0x426b93..0x426b9b: movsx ecx, bx; edx = [[ebp-0xc]]; movzx ecx, word [edx+2*ecx]
            const id = this.actorIds[(i << 16) >> 16] & 0xffff;
            result = stream.writeInt32(id); // 0x426b9f..0x426ba4: push ecx; ecx = esi; call [vt+0x10]
            i = ((i + 1) << 16) >> 16;      // 0x426ba7: inc bx
            if (i >= count) {                   // 0x426ba9..0x426bac: cmp bx, di; jge 0x426bb9 (signed)
              break;
            }
          }                                   // 0x426bae: jmp 0x426b93
        }
      } else {
        result = stream.writeInt32(0);       // 0x426bb0..0x426bb6: push 0; ecx = esi; call [vt+0x10]
      }
      // 0x426bb9..0x426bc0: cmp dword [this+0x18], 0; jne 0x426be6
      if (this.targetIds === 0) {
        result = stream.writeInt32(0);       // 0x426bc2..0x426bc8: push 0; ecx = esi; call [vt+0x10]
      } else {
        const count = this.targetCount;         // 0x426be6..0x426be9: di = word [ecx+0x22]
        result = stream.writeInt16(count);       // 0x426bed..0x426bf2: push edi; ecx = esi; call [vt+0xc]
        let i: any = 0;                           // 0x426bf5: xor ebx, ebx
        if (count > i) {                        // 0x426bf7..0x426bfa: cmp di, bx; jle 0x426bcb (signed)
          // 0x426bfc..0x426c02: [ebp-0x8] = &this->targetIds (+0x18)
          for (;;) {
            // 0x426c05..0x426c0d: movsx ecx, bx; edx = [[ebp-0x8]]; movzx ecx, word [edx+2*ecx]
            const id = this.targetIds[(i << 16) >> 16] & 0xffff;
            result = stream.writeInt32(id); // 0x426c11..0x426c16: push ecx; ecx = esi; call [vt+0x10]
            i = ((i + 1) << 16) >> 16;      // 0x426c19: inc bx
            if (i >= count) {                   // 0x426c1b..0x426c1e: cmp bx, di; jge 0x426bcb (signed)
              break;
            }
          }                                   // 0x426c20: jmp 0x426c05
        }
      }
      // 0x426bcb..0x426bd2: cmp dword [this+0x1c], 0; jne 0x426c22
      if (this.params === 0) {
        result = stream.writeInt32(0);       // 0x426bd4..0x426bda: push 0; ecx = esi; call [vt+0x10]
        return result;                           // 0x426bdd..0x426be3: ret 4
      }
      const count = this.paramCount;           // 0x426c22..0x426c25: di = word [ecx+0x24]
      result = stream.writeInt16(count);         // 0x426c29..0x426c2e: push edi; ecx = esi; call [vt+0xc]
      let i: any = 0;                             // 0x426c31: xor ebx, ebx
      if (count > i) {                          // 0x426c33..0x426c36: cmp di, bx; jle 0x426bdd (signed)
        // 0x426c38..0x426c3e: [ebp-0x4] = &this->params (+0x1c)
        for (;;) {
          // 0x426c41..0x426c49: movsx ecx, bx; edx = [[ebp-4]]; push dword [edx+4*ecx]
          result = stream.writeInt32(this.params[(i << 16) >> 16] | 0);   // 0x426c4c..0x426c50: call [vt+0x10]
          i = ((i + 1) << 16) >> 16;        // 0x426c53: inc bx
          if (i >= count) {                     // 0x426c55..0x426c58: cmp bx, di; jge 0x426bdd (signed)
            break;
          }
        }                                     // 0x426c5e: jmp 0x426c41
      }
      return result;                             // 0x426bdd..0x426be3: ret 4
    }

    // Original: sub_426c60 at 0x426c60
    // vtable slot +0x48 (Read); thiscall (this, CGameInput* stream), `ret 4` (0x426da1).
    // Stream slots (ControlsCommands.md "Stream interfaces"): +0x10 int16* out, +0x14 int32* out.
    readFromStream(stream: any): any {
      let rv: any;
      let idx: any;
      const playerIdRef = localRef(0);              // [ebp-0xc] int32 local (stack garbage until written by the callee)
      const countRef = localRef(0);             // [ebp-0x10] int16 local (count)
      const actorIdRef = localRef(0);              // [ebp-0x8] int32 local
      const targetIdRef = localRef(0);              // [ebp-0x4] int32 local
      rv = stream.readInt32(playerIdRef);     // 0x426c6f..0x426c77: lea eax,[ebp-0xc]; push eax; ecx = esi; call [vt+0x14]
      this.issuingPlayerId = playerIdRef.get() & 0xffff;   // 0x426c7a..0x426c81: ax = word [ebp-0xc]; mov word [ecx+0x10], ax
      rv = stream.readInt16(countRef);    // 0x426c85..0x426c8d: lea eax,[ebp-0x10]; push eax; call [vt+0x10]
      this.actorCount = (countRef.get() << 16) >> 16;   // 0x426c90..0x426c97: ax = word [ebp-0x10]; mov word [ecx+0x20], ax
      if (((countRef.get() << 16) >> 16) !== 0) {   // 0x426c9b..0x426ca0: cmp word [ebp-0x10], 0; je 0x426ce4
        // 0x426ca2..0x426cb1: movsx edx, word [ebp-0x10]; add edx, edx; push edx; call sub_46a378 (operator new);
        // mov [ecx+0x14], eax. operator new(n*2) @0x426ca9: raw buffer, int16 elements only.
        // UNVERIFIED: a negative count makes the original request a huge size. operator new returns NULL on
        // failure, never throws (crt-library.md §3.4 / sub_46de14), but malloc's `size + 4` (0x46b42e) wraps for
        // counts -1/-2, so the result is either NULL or a small block; the fill loop is skipped either way
        // (jle 0x426cbd). `new Int16Array(negative)` throws RangeError here instead.
        rv = new Int16Array((countRef.get() << 16) >> 16);
        this.actorIds = rv;
        idx = 0;                              // 0x426cb4: xor ebx, ebx
        if (((countRef.get() << 16) >> 16) > idx) {   // 0x426cb9..0x426cbd: cmp word [ebp-0x10], bx; jle 0x426ce4 (signed)
          // 0x426cbf..0x426cc1: edi = &this->actorIds (+0x14) (buffer pointer re-read every iteration)
          do {
            rv = stream.readInt32(actorIdRef);   // 0x426cc4..0x426ccc: lea ecx,[ebp-8]; push ecx; ecx = esi; call [vt+0x14]
            const id = (actorIdRef.get() << 16) >> 16; // 0x426ccf: cx = word [ebp-8]
            // 0x426cd3..0x426cd8: movsx edx, bx; eax = [edi]; mov word [eax+2*edx], cx
            rv = this.actorIds;
            rv[(idx << 16) >> 16] = id;
            idx = ((idx + 1) << 16) >> 16;    // 0x426cdc: inc bx
          } while (idx < ((countRef.get() << 16) >> 16));   // 0x426cde..0x426ce2: cmp bx, word [ebp-0x10]; jl 0x426cc4
        }
      }
      rv = stream.readInt16(countRef);    // 0x426ce4..0x426cec: lea eax,[ebp-0x10]; push eax; call [vt+0x10]
      this.targetCount = (countRef.get() << 16) >> 16;   // 0x426cef..0x426cf6: mov word [ecx+0x22], ax
      if (((countRef.get() << 16) >> 16) !== 0) {   // 0x426cfa..0x426cff: cmp word [ebp-0x10], 0; je 0x426d43
        // 0x426d01..0x426d10: movsx edx, word [ebp-0x10]; add edx, edx; push edx; call sub_46a378; mov [ecx+0x18], eax.
        // operator new(n*2) @0x426d08: raw buffer, int16 elements only.
        // UNVERIFIED: negative count, as above.
        rv = new Int16Array((countRef.get() << 16) >> 16);
        this.targetIds = rv;
        idx = 0;                              // 0x426d13: xor ebx, ebx
        if (((countRef.get() << 16) >> 16) > idx) {   // 0x426d18..0x426d1c: cmp word [ebp-0x10], bx; jle 0x426d43 (signed)
          // 0x426d1e..0x426d20: edi = &this->targetIds (+0x18)
          do {
            rv = stream.readInt32(targetIdRef);   // 0x426d23..0x426d2b: lea ecx,[ebp-4]; push ecx; ecx = esi; call [vt+0x14]
            const id = (targetIdRef.get() << 16) >> 16; // 0x426d2e: cx = word [ebp-4]
            // 0x426d32..0x426d37: movsx edx, bx; eax = [edi]; mov word [eax+2*edx], cx
            rv = this.targetIds;
            rv[(idx << 16) >> 16] = id;
            idx = ((idx + 1) << 16) >> 16;    // 0x426d3b: inc bx
          } while (idx < ((countRef.get() << 16) >> 16));   // 0x426d3d..0x426d41: cmp bx, word [ebp-0x10]; jl 0x426d23
        }
      }
      rv = stream.readInt16(countRef);    // 0x426d43..0x426d4b: lea eax,[ebp-0x10]; push eax; call [vt+0x10]
      const numParams = (countRef.get() << 16) >> 16;  // 0x426d4e: ax = word [ebp-0x10]
      this.paramCount = numParams;                 // 0x426d52..0x426d55: mov word [ecx+0x24], ax
      if (numParams === 0) {                         // 0x426d59..0x426d5e: cmp word [ebp-0x10], 0; je 0x426d9b
        // eax = (stream call result & 0xffff0000) | ax (0x426d4e writes only ax)
        return setLo16(rv, numParams);              // 0x426d9b..0x426da1: ret 4
      }
      // 0x426d60..0x426d70: movsx edx, word [ebp-0x10]; shl edx, 2; push edx; call sub_46a378; mov [ecx+0x1c], eax.
      // operator new(n*4) @0x426d68: raw buffer, int32 elements only.
      // UNVERIFIED: negative count, as above (`new Int32Array(negative)` throws RangeError).
      rv = new Int32Array(numParams);
      this.params = rv;
      idx = 0;                                // 0x426d73: xor ebx, ebx
      if (((countRef.get() << 16) >> 16) > idx) {   // 0x426d78..0x426d7c: cmp word [ebp-0x10], bx; jle 0x426d9b (signed)
        // 0x426d7e..0x426d80: edi = &this->params (+0x1c)
        do {
          // 0x426d83..0x426d88: movsx ecx, bx; edx = [edi]; lea ecx, [edx+4*ecx] (&buf[i], scalar out-param §4)
          // 0x426d8b..0x426d90: push ecx; ecx = esi; call [vt+0x14]
          rv = stream.readInt32(ref(this.params, (idx << 16) >> 16));
          idx = ((idx + 1) << 16) >> 16;      // 0x426d93: inc bx
        } while (idx < ((countRef.get() << 16) >> 16));   // 0x426d95..0x426d99: cmp bx, word [ebp-0x10]; jl 0x426d83
      }
      return rv;                             // 0x426d9b..0x426da1: ret 4
    }

    // Original: sub_426da4 at 0x426da4
    // vtable slot +0x5c (Validate); fastcall (ecx = this), plain `ret` (0x426e85 / 0x426e98).
    validateCommand(): any {
      // 0x426db0..0x426dbb: push dword [this+0x10] (argument-widening read; world vt+4 = sub_43ab22 reads
      // `word [ebp+8]`, ControlsCommands.md §3.1 overlaps); ecx = [this+8] (world); call [vt+0x4]
      const player = this.world.getObjectById(this.issuingPlayerId);
      if (!player) {                           // 0x426dbe / 0x426dc3: test eax, eax; je 0x426e7d
        return 0;                             // 0x426e7d: xor eax, eax
      }
      if (!player.isAlive()) {       // 0x426dc9..0x426dd2: ecx = eax; call [vt+0x54]; test eax; je 0x426e7d
        return 0;
      }
      if (this.actorIds !== 0) {          // 0x426dd8..0x426ddf: cmp dword [eax+0x14], 0; je 0x426e34
        let i: any = 0;                           // 0x426de1: xor esi, esi
        const count = this.actorCount;         // 0x426de3: di = word [eax+0x20]
        if (count > i) {                        // 0x426de7..0x426dea: cmp di, si; jle 0x426e34 (signed)
          // 0x426dec..0x426df8: [ebp-0x10] = &this->world (+0x8); [ebp-0xc] = &this->actorIds (+0x14) (both re-read per iteration)
          do {
            // 0x426dfb..0x426e03: movsx ecx, si; edx = [[ebp-0xc]]; push dword [edx+2*ecx]
            // (argument-widening read of the int16 element; sub_43ab22 reads only the low word)
            // 0x426e06..0x426e0d: ecx = [[ebp-0x10]] (world); call [vt+0x4]
            const obj = this.world.getObjectById(this.actorIds[(i << 16) >> 16]);
            if (!obj) {                       // 0x426e10..0x426e14: ebx = eax; test ebx, ebx; je 0x426e7d
              return 0;
            }
            if (!obj.isAlive()) {     // 0x426e16..0x426e1f: ecx = ebx; call [vt+0x54]; test eax; je 0x426e7d
              return 0;
            }
            if (obj.getOwner() !== player) {   // 0x426e21..0x426e2b: call [vt+0x78]; cmp eax, [ebp-0x14]; jne 0x426e7d
              return 0;
            }
            i = ((i + 1) << 16) >> 16;      // 0x426e2d: inc si
          } while (i < count);                  // 0x426e2f..0x426e32: cmp si, di; jl 0x426dfb (signed)
        }
      }
      if (this.targetIds === 0) {          // 0x426e34..0x426e3b: cmp dword [eax+0x18], 0; je 0x426e8d
        return 1;                             // 0x426e8d: mov eax, 1
      }
      let i: any = 0;                             // 0x426e3d: xor esi, esi
      const count = this.targetCount;           // 0x426e3f: di = word [eax+0x22]
      if (count <= i) {                         // 0x426e43..0x426e46: cmp di, si; jle 0x426e8d (signed)
        return 1;                             // 0x426e8d: mov eax, 1
      }
      // 0x426e48..0x426e54: [ebp-0x8] = &this->world (+0x8); [ebp-0x4] = &this->targetIds (+0x18)
      do {
        // 0x426e57..0x426e5f: movsx ecx, si; edx = [[ebp-4]]; push dword [edx+2*ecx] (argument-widening read)
        // 0x426e62..0x426e69: ecx = [[ebp-8]] (world); call [vt+0x4]
        const obj = this.world.getObjectById(this.targetIds[(i << 16) >> 16]);
        if (!obj) {                           // 0x426e6c..0x426e70: ebx = eax; test ebx, ebx; je 0x426e7d
          return 0;
        }
        if (!obj.isAlive()) {         // 0x426e72..0x426e7b: ecx = ebx; call [vt+0x54]; test eax; jne 0x426e86
          return 0;                           // 0x426e7d: xor eax, eax
        }
        i = ((i + 1) << 16) >> 16;          // 0x426e86: inc si
      } while (i < count);                      // 0x426e88..0x426e8b: cmp si, di; jl 0x426e57 (signed)
      return 1;                               // 0x426e8d: mov eax, 1
    }

    // Original: sub_426ea0 at 0x426ea0
    // vtable slot +0x6c (AllocBuffers); thiscall (this, int16 n14, int16 n18, int16 n1c), `ret 0xc` (0x426f0b).
    // Returns ax-only per _abi.json: when the +0x1c buffer is allocated eax is that buffer pointer
    // (0x426efc..0x426f01); otherwise only ax = (int16)arg4 is defined (0x426eec), the upper half being the
    // previous eax (a buffer pointer or the caller's eax). Callers that use the result need an UNVERIFIED note.
    /** Sets list counts and allocates actor-id, target-id (int16) and param (int32) buffers. */
    allocArgLists(actorCount: any, targetCount: any, paramCount: any): any {
      const numActors = (actorCount << 16) >> 16;          // 0x426ea8: si = word [ebp+8]
      const numTargets = (targetCount << 16) >> 16;          // 0x426eac: di = word [ebp+0xc]
      this.actorCount = numActors;                    // 0x426eb0: mov word [ebx+0x20], si
      this.targetCount = numTargets;                    // 0x426eb4: mov word [ebx+0x22], di
      const numParams = (paramCount << 16) >> 16;          // 0x426eb8: cx = word [ebp+0x10]
      this.paramCount = numParams;                    // 0x426ebc: mov word [ebx+0x24], cx
      if (numActors > 0) {                           // 0x426ec0..0x426ec3: test si, si; jle 0x426ed6 (signed)
        // 0x426ec5..0x426ed0: movsx ecx, si; add ecx, ecx; push ecx; call sub_46a378; mov [ebx+0x14], eax
        this.actorIds = new Int16Array(numActors);  // operator new(n*2) @0x426ecb: raw buffer, int16 elements only
      }
      if (numTargets > 0) {                           // 0x426ed6..0x426ed9: test di, di; jle 0x426eec (signed)
        // 0x426edb..0x426ee6: movsx ecx, di; add ecx, ecx; push ecx; call sub_46a378; mov [ebx+0x18], eax
        this.targetIds = new Int16Array(numTargets);  // operator new(n*2) @0x426ee1: raw buffer, int16 elements only
      }
      const paramLen = (paramCount << 16) >> 16;          // 0x426eec: ax = word [ebp+0x10]
      if (paramLen > 0) {                           // 0x426ef0..0x426ef3: test ax, ax; jle 0x426f07 (signed)
        // 0x426ef5..0x426f01: movsx ecx, ax; shl ecx, 2; push ecx; call sub_46a378; mov [ebx+0x1c], eax
        const buf = new Int32Array(paramLen);       // operator new(n*4) @0x426efc: raw buffer, int32 elements only
        this.params = buf;
        return buf;                           // 0x426f07..0x426f0b: eax = buffer pointer
      }
      return paramLen;                              // 0x426f07..0x426f0b: ax-only result
    }

    // Original: sub_426f10 at 0x426f10
    // vtable slot +0x78 (GetPlayer); fastcall (ecx = this), plain `ret` (0x426f23).
    /** Looks up the issuing player object in the world by stored player id. */
    getIssuingPlayer(): any {
      // 0x426f16..0x426f1e: push dword [ebx+0x10] (argument-widening read; world vt+4 = sub_43ab22 reads
      // `word [ebp+8]`); ecx = [ebx+8] (world); call [vt+0x4]; eax = its result
      return this.world.getObjectById(this.issuingPlayerId);
    }

    // Original: sub_426f24 at 0x426f24
    // vtable slot +0x7c; fastcall (ecx = this), plain `ret` (0x426f3f).
    /** Removes the command from world table/scheduler, then finishes it. */
    cancelCommand(): any {
      this.world.unregisterObject(this);       // 0x426f2a..0x426f2e: push ebx; ecx = [ebx+8] (world); call sub_43ab50 (ret 4)
      return this.finishCommand();         // 0x426f33..0x426f37: ecx = ebx; call [vt+0x88]; eax = its result
    }

    // Original: sub_426f40 at 0x426f40
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x426f5a).
    /** Completes the command: queues it on world delete list, clears actor's current command. */
    finishCommand(): any {
      // 0x426f47..0x426f52: push 0xf; push this; ecx = [this+8] (world); call sub_43ae61 (ret 8); eax = its result
      return this.world.addToCategoryList(this, 0xf);
    }

    // Original: sub_429780 at 0x429780
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), `ret 4` (0x4297a4).
    /** Deleting destructor: runs command dtor, frees memory when flags bit 0 set. */
    destroyCommand(flags: any): any {
      if (this) {                             // 0x429786..0x429788: test ebx, ebx; je 0x4297a0
        this.destructCommand();                     // 0x42978a..0x42978c: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x429791..0x429795: test byte [ebp+8], 1; je 0x4297a0
          crtOperatorDelete(this);                   // 0x429797..0x42979d: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x4297a0: mov eax, ebx
    }

    // Original: sub_426a90 at 0x426a90
    // ctor: thiscall (this, world), `ret 4` (0x426af2).
    /** Constructor (CCommand). */
    initCommand(world: any): any {
      this.initFactoryObject();                       // 0x426a95..0x426a99: ebx = ecx; ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CCommand);                // 0x426a9e: mov dword [ebx], 0x483830
      this.world = world;                   // 0x426aa7: mov [ebx+8], eax (world)
      if (world && world.getLocalPlayer()) {           // 0x426aaa..0x426ab7: test eax; je; ecx = eax; call sub_43c184; test eax; je 0x426ad0
        const localPlayer = this.world.getLocalPlayer(); // 0x426ab9..0x426ac1: ecx = [ebx+8]; call sub_43c184; esi = eax
        // 0x426ac3..0x426ac7: ecx = esi; call [vt+0x8] (player id); 0x426aca: mov word [ebx+0x10], ax
        this.issuingPlayerId = localPlayer.getObjectId() & 0xffff;
      } else {
        this.issuingPlayerId = 0;                  // 0x426ad0: mov word [ebx+0x10], 0
      }
      this.actorIds = 0;                    // 0x426ad6..0x426ad8: xor eax, eax; mov [ebx+0x14], eax (NULL)
      this.targetIds = 0;                    // 0x426adb: mov [ebx+0x18], eax (NULL)
      this.params = 0;                    // 0x426ade: mov [ebx+0x1c], eax (NULL)
      this.actorCount = 0;                    // 0x426ae1: mov word [ebx+0x20], ax
      this.targetCount = 0;                    // 0x426ae5: mov word [ebx+0x22], ax
      this.paramCount = 0;                    // 0x426ae9: mov word [ebx+0x24], ax
      return this;                            // 0x426aed: mov eax, ebx
    }

    // Original: sub_426af5 at 0x426af5
    // dtor: fastcall (ecx = this), plain `ret` (0x426b10). eax = sub_426b11's result.
    /** Destructor (CCommand); does not free the object. */
    destructCommand(): any {
      setClass(this, CCommand);                // 0x426afb: mov dword [ebx], 0x483830
      this.issuingPlayerId = 0;                    // 0x426b01: mov word [ebx+0x10], 0
      return CCommand.prototype.freeArgLists.call(this);                // 0x426b07..0x426b09: ecx = ebx; call sub_426b11
    }







}

