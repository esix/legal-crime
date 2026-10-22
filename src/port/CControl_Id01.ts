// CControl_Id01 — vtable 0x475e3c, base CControl (0x475ec4), size 0x7878 (ControlsCommands.md §2.1).
// Map / city-layout control: parses the map text file, builds the city blocks and start points.
// Faithful port; see docs/specs/structs/_conventions.md.
// Helper (not an original function): a pointer to a 4-byte slot inside a stack-local byte area,
// used as an fscanf "%d" out-param (_conventions.md §4 ref semantics). The original passes
// &word locals [ebp-0x36]/[ebp-0x34]/[ebp-0x32] that sit 2 bytes apart, and "%d" stores a full
// dword, so each store overwrites the following word. A raw byte view of the frame (rd32/wr32, §12b)
// reproduces that overlap.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { elemPtr, lo16s, lo16u, localRef, pack16, rd16s, rd32, ref, wr16, wr32 } from "../runtime/mem.js";
import { CControl, setClass, sub_420312 } from "./classes.ts";
import { sub_404b90, sub_4691c0, sub_469380, sub_46a378, sub_46a388, sub_46a3a4, sub_46ae64, sub_46af0c, sub_46af58, sub_46afdc } from "./crt.js";
import { sub_4207d0, sub_4207e0, sub_4207f3, sub_420806 } from "./free_41bf1c.js";
// </imports>

function stackDwordRef(frame: any, off: any) {
  return {
    get: () => rd32(frame, off),
    set: (v: any) => { wr32(frame, off, v | 0); },
  };
}

// vtable 0x475e3c
export class CControl_Id01 extends CControl {
    // Port of sub_403450 — PseudoC-result/sub_403450.c; ghidra fcn.00403450.c (absent); disasm 0x403450
    // vtable slot +0x50 (type id). No register/stack inputs; plain ret (0x403456). ecx param per §7a Q1 (vtable slot; unused).
    getFactoryId(): any {
      return 1;                       // 0x403453: mov al, 0x1 — al-only return (upper eax bits are the caller's)
    }

    // Port of sub_403457 — PseudoC-result/sub_403457.c; ghidra fcn.00403457.c (absent); disasm 0x403457
    // vtable slot +0x2c (Execute); thiscall (this, s0), ret 4 (0x40347b). s0 is never read.
    onTimerEvent(eventCode: any): any {
      // 0x40345e..0x403466: movsx eax, word [this+0x14]; push eax; call sub_46afdc (srand)
      sub_46afdc(this.field_0x14);
      G.data_4a0cbc = this;           // 0x40346b..0x40346e: mov dword [0x4a0cbc], this
      return 0;                       // 0x403476: xor eax, eax
    }

    // Port of sub_403480 — PseudoC-result/sub_403480.c; ghidra fcn.00403480.c (absent); disasm 0x403480
    // thiscall (this) only; plain ret (0x403554). Splits the block records (+0x1e) into CControl_Id31
    // chunks of <= 0x14 and the start points (+0x754e) into CControl_Id32 chunks of <= 0x1e, and hands
    // each chunk to the world (sub_43b297).
    onAfterIssue(): any {
      let bx: any = 0;                     // 0x40348b: xor ebx, ebx (upper half of ebx stays 0; only bx changes)
      // 0x40348d: cmp word [esi+0x16], bx; jg 0x403555 (signed 16)
      if (this.field_0x16 > bx) {
        // 0x403555..0x40355e: [ebp-0x18] = &this->+0x16; [ebp-0x14] = &this->+0x8
        do {
          // 0x403561..0x40356f: ecx = movsx [+0x16] - movsx bx; edx = movsx bx; [ebp-0x8] = edx
          const ecx = this.field_0x16 - bx;
          const var_8 = bx;
          if (ecx > 0x14) {           // 0x40356c: cmp ecx, 0x14; jle 0x4035b1 (signed)
            let edi: any = sub_46a378(0x8c); // 0x403574: push 0x8c; call operator new
            zeroInit(edi, 'CControl_Id31'); // decision X2 (ctor sub_403da1 = CControl_Id31)
            if (edi) {                // 0x403583: test edi, edi; je 0x4035a0
              // 0x403587..0x403599: push 0x14; push var_8*6 + this + 0x1e; ecx = edi; call sub_403da1
              // pointer to element var_8 of the +0x1e record array (stride 6 @0x40358c..0x40358f) → ElemPtr (§12b)
              edi = edi.initControlId31(elemPtr(this.field_0x1e, var_8, 6), 0x14);
            }
            // 0x4035a0..0x4035a6: push edi; ecx = [this+0x8] (world); call sub_43b297
            this.field_0x8.issueCommand(edi);
            bx = (((bx + 0x14) << 16) >> 16); // 0x4035ab: add bx, 0x14
          } else {
            let edi: any = sub_46a378(0x8c); // 0x4035b1: push 0x8c; call operator new
            zeroInit(edi, 'CControl_Id31'); // decision X2 (ctor sub_403da1 = CControl_Id31)
            if (edi) {                // 0x4035c0: test edi, edi; je 0x4035e2
              // 0x4035c4..0x4035ca: mov cx, word [esi+0x16]; sub ecx, ebx; push ecx — callee
              // sub_403da1 reads it as word [ebp+0xc] (0x403dba/0x403dd0), so only the low 16 bits pass (X1).
              // 0x4035cb..0x4035db: push movsx(bx)*6 + this + 0x1e; ecx = edi; call sub_403da1
              // pointer to element bx of the +0x1e record array → ElemPtr (§12b)
              edi = edi.initControlId31(elemPtr(this.field_0x1e, bx, 6), ((this.field_0x16 - bx) << 16) >> 16);
            }
            // 0x4035e2..0x4035e8: push edi; ecx = [this+0x8]; call sub_43b297
            this.field_0x8.issueCommand(edi);
            bx = this.field_0x16;      // 0x4035ed..0x4035f0: mov bx, word [this+0x16]
          }
          // 0x4035f3..0x4035fc: mov cx, word [this+0x16]; cmp cx, bx; jg 0x403561 (signed 16)
        } while (this.field_0x16 > bx);
        // 0x403602: jmp 0x403497
      }
      // 0x403497: xor ebx, ebx
      bx = 0;
      // 0x403499: cmp word [esi+0x1a], bx; jle 0x40354e (signed 16)
      if (this.field_0x1a <= bx) {
        return;                       // 0x40354e..0x403554 — eax not set here: original returns stale eax
      }
      // 0x4034a3..0x4034ac: [ebp-0x10] = &this->+0x1a; [ebp-0xc] = &this->+0x8
      do {
        // 0x4034af..0x4034bd: ecx = movsx [+0x1a] - movsx bx; edx = movsx bx; [ebp-0x4] = edx
        const ecx = this.field_0x1a - bx;
        const var_4 = bx;
        if (ecx > 0x1e) {             // 0x4034ba: cmp ecx, 0x1e; jle 0x4034fe (signed)
          let edi: any = sub_46a378(0x8c); // 0x4034c2: push 0x8c; call operator new
          zeroInit(edi, 'CControl_Id32'); // decision X2 (ctor sub_403f30 = CControl_Id32)
          if (edi) {                  // 0x4034d1: test edi, edi; je 0x4034ed
            // 0x4034d5..0x4034e6: push 0x1e; push this + 4*var_4 + 0x754e; ecx = edi; call sub_403f30
            // pointer to element var_4 of the +0x754e start-point array (stride 4 @0x4034da) → ElemPtr (§12b)
            edi = edi.initControlId32(elemPtr(this.field_0x754e, var_4, 4), 0x1e);
          }
          // 0x4034ed..0x4034f3: push edi; ecx = [this+0x8] (world); call sub_43b297
          this.field_0x8.issueCommand(edi);
          bx = (((bx + 0x1e) << 16) >> 16); // 0x4034f8: add bx, 0x1e
        } else {
          let edi: any = sub_46a378(0x8c); // 0x4034fe: push 0x8c; call operator new
          zeroInit(edi, 'CControl_Id32'); // decision X2 (ctor sub_403f30 = CControl_Id32)
          if (edi) {                  // 0x40350d: test edi, edi; je 0x40352e
            // 0x403511..0x403517: mov cx, word [esi+0x1a]; sub ecx, ebx; push ecx — callee
            // sub_403f30 reads it as word [ebp+0xc] (movsx), so only the low 16 bits pass (X1).
            // 0x403518..0x403527: push this + 4*movsx(bx) + 0x754e; ecx = edi; call sub_403f30
            // pointer to element bx of the +0x754e start-point array → ElemPtr (§12b)
            edi = edi.initControlId32(elemPtr(this.field_0x754e, bx, 4), ((this.field_0x1a - bx) << 16) >> 16);
          }
          // 0x40352e..0x403534: push edi; ecx = [this+0x8]; call sub_43b297
          this.field_0x8.issueCommand(edi);
          bx = this.field_0x1a;        // 0x403539..0x40353c: mov bx, word [this+0x1a]
        }
        // 0x40353f..0x403548: mov cx, word [this+0x1a]; cmp cx, bx; jg 0x4034af (signed 16)
      } while (this.field_0x1a > bx);
      return;                         // 0x40354e..0x403554 — eax not set here: original returns stale eax (last call's result)
    }

    // Port of sub_403607 — PseudoC-result/sub_403607.c; ghidra fcn.00403607.c (absent); disasm 0x403607
    // vtable slot +0x74 (append block records); thiscall (this, s0 = src records, s1 = count read as word), ret 8 (0x40363b).
    /** Appends 6-byte block records to the block array and advances the cursor. */
    appendBlockRecords(records: any, count: any): any {
      // 0x40360d..0x403616: movsx eax, word [ebp+0xc]; eax *= 6; push eax (byte count)
      // 0x403617: push [ebp+8] (src)
      // 0x40361a..0x403628: push movsx(word [this+0x18])*6 + this + 0x1e (dst)
      // 0x403629: call sub_469380 (memmove)
      // dst = pointer to element [this+0x18] of the +0x1e record array (stride 6 @0x40361e..0x403621) → ElemPtr (§12b).
      // UNVERIFIED: original can overflow field_0x1e here (no bound check against 5000 elements; X8).
      sub_469380(elemPtr(this.field_0x1e, this.field_0x18, 6), records, Math.imul(lo16s(count), 6));
      // 0x40362e..0x403632: mov ax, word [ebp+0xc]; add word [ebx+0x18], ax
      this.field_0x18 = ((this.field_0x18 + lo16s(count)) << 16) >> 16;
      // 0x403636..0x40363b: eax = memmove's dst with its low word replaced by arg3's — a pointer value that
      // has no JS equivalent; not returned. UNVERIFIED: not representable. The known caller sub_403f00 (@0x403f1c, via
      // the global 0x4a0cbc) discards it (0x403f1f: mov eax, 0x1).
      return;
    }

    // Port of sub_403640 — PseudoC-result/sub_403640.c; ghidra fcn.00403640.c (absent); disasm 0x403640
    // vtable slot +0x78 (append start points); thiscall (this, s0 = src points, s1 = count read as word), ret 8 (0x40368c).
    /** Appends start points; when all received, builds city and queues itself for deletion. */
    appendStartPoints(points: any, count: any): any {
      // 0x403646..0x40364d: movsx eax, word [ebp+0xc]; shl eax, 2; push eax (byte count)
      // 0x40364e: push [ebp+8] (src)
      // 0x403651..0x40365d: push this + 4*movsx(word [this+0x1c]) + 0x754e (dst)
      // 0x40365e: call sub_469380 (memmove)
      // dst = pointer to element [this+0x1c] of the +0x754e start-point array (stride 4 @0x403655) → ElemPtr (§12b).
      // UNVERIFIED: original can overflow field_0x754e here (no bound check against 200 elements; X8).
      sub_469380(elemPtr(this.field_0x754e, this.field_0x1c, 4), points, lo16s(count) << 2);
      // 0x403663..0x403667: mov ax, word [ebp+0xc]; add word [ebx+0x1c], ax
      this.field_0x1c = ((this.field_0x1c + lo16s(count)) << 16) >> 16;
      // 0x40366b..0x403676: mov ax, word [ebx+0x1c]; cmp ax, word [ebx+0x1a]; jne 0x40368a
      if (this.field_0x1c === this.field_0x1a) {
        this.buildCity();        // 0x403678..0x40367c: ecx = ebx; call [vt+0x6c]
        // 0x40367f..0x403685: push 0xf; push ebx; ecx = [ebx+0x8] (world); call sub_43ae61
        this.field_0x8.addToCategoryList(this, 0xf);
      }
      // 0x40368a..0x40368c: eax not set by this function: original returns stale eax
      return;
    }

    // Port of sub_403690 — PseudoC-result/sub_403690.c; ghidra fcn.00403690.c (absent); disasm 0x403690
    // vtable slot +0x6c (build the city from the records); thiscall (this) only; plain ret (0x403707).
    /** Allocates the map grid, places start points and creates all city blocks. */
    buildCity(): any {
      // 0x40369b..0x4036a9: push dword [ebx+0x10]; push dword [ebx+0x12]; ecx = [ebx+0x8]; call sub_43a873
      // (argument-widening pushes of int16 fields; sub_43a873 reads words [ebp+0x8] @0x43a882 and [ebp+0xc] @0x43a87e — X1 narrow)
      this.field_0x8.initMapGrid(this.field_0x12, this.field_0x10);
      // 0x4036ae..0x4036bd: push dword [ebx+0x1a]; push &this->+0x754e; ecx = world; call sub_43bd80
      // (sub_43bd80 reads the count as movsx word [ebp+0xc] — X1 narrow). &this->+0x754e = pointer to element 0 of
      // the embedded 4-byte record array: elemPtr (§12b).
      this.field_0x8.setStartPositions(elemPtr(this.field_0x754e, 0, 4), this.field_0x1a);
      let si: any = 0;                     // 0x4036c2: xor esi, esi
      // 0x4036c4: cmp word [ebx+0x16], si; jg 0x403708 (signed 16)
      if (this.field_0x16 > si) {
        // 0x403708..0x403711: [ebp-0x18] = &this->+0x8; [ebp-0x14] = &this->+0x16
        do {
          // 0x403714: cmp si, 0x7f; jbe 0x40375e (unsigned 16)
          if ((si & 0xffff) <= 0x7f) {
            // 0x40375e..0x403768: ecx = movsx(si)*6 + this; edi = dword [ecx+0x1e] (x | y<<16)
            const rec = this.field_0x1e[si];
            const edi = pack16(rec.field_0x0, rec.field_0x2);
            let var_1c: any = sub_46a378(0x68); // 0x40376b..0x403770: push 0x68; call operator new
            zeroInit(var_1c, 'CCityBlock'); // decision X2 (ctor sub_420312 = CCityBlock)
            if (var_1c) {             // 0x403778: test eax, eax; je 0x403793
              // 0x40377f..0x40378b: push dword [ecx+0x22]; push edi; push [ebx+0x8]; ecx = eax; call sub_420312
              // dword [rec+4] = type | next.x<<16; sub_420312 reads only word [ebp+0x10]
              // (0x420335, 0x42036b, 0x4203e6) — X1 narrow: the record's +4 word.
              var_1c = sub_420312(var_1c, this.field_0x8, edi, rec.field_0x4);
            }
            // 0x403793..0x40379b: push var_1c; ecx = [this+0x8]; call sub_43a990
            this.field_0x8.registerObject(var_1c);
          } else {
            // 0x40371a..0x403724: ecx = movsx(si)*6 + this; edi = dword [ecx+0x1e] (x | y<<16)
            const rec = this.field_0x1e[si];
            const edi = pack16(rec.field_0x0, rec.field_0x2);
            let var_20: any = sub_46a378(0x68); // 0x403727..0x40372c: push 0x68; call operator new
            zeroInit(var_20, 'CCityBlock'); // decision X2 (ctor sub_420312 = CCityBlock)
            if (var_20) {             // 0x403734: test eax, eax; je 0x40374f
              // 0x40373b..0x403747: push dword [ecx+0x22]; push edi; push [ebx+0x8]; ecx = eax; call sub_420312
              var_20 = sub_420312(var_20, this.field_0x8, edi, rec.field_0x4);
            }
            // 0x40374f..0x403757: push var_20; ecx = [this+0x8]; call sub_43a990
            this.field_0x8.registerObject(var_20);
          }
          si = ((si + 1) << 16) >> 16; // 0x4037a0: inc si
          // 0x4037a2..0x4037ab: mov cx, word [this+0x16]; cmp cx, si; jg 0x403714 (signed 16)
        } while (this.field_0x16 > si);
        // 0x4037b1: jmp 0x4036ca
      }
      // 0x4036ca..0x4036d8: push dword [ebx+0x7870]; ecx = [ebx+0x8]; call sub_404b50
      this.field_0x8.setAlliedVictoryMode(this.field_0x7870);
      // 0x4036dd..0x4036e8: push dword [ebx+0x7874]; ecx = world; call sub_404b70
      this.field_0x8.setStartingMoney(this.field_0x7874);
      this.field_0x8.startWorldTimers();      // 0x4036ed..0x4036f2: ecx = world; call sub_43a946
      this.field_0x8.markMapLoaded();      // 0x4036f7..0x4036fc: ecx = world; call sub_43b210
      // 0x403701..0x403707: eax not set by this function (holds sub_43b210's eax): original returns stale eax
      return;
    }

    // Port of sub_4037b6 — PseudoC-result/sub_4037b6.c; ghidra fcn.004037b6.c (absent); disasm 0x4037b6
    // vtable slot +0x70 (parse the map text file); thiscall (this, s0 = file name), ret 4 (0x403a54 / 0x403c1a).
    // Returns 1 on success, 0 on any failure (failure paths leave the file open and the grid unfreed, as the original).
    /** Parses the map text file (XDIM/YDIM, blocks, start points); returns 1 on success. */
    loadMapFile(fileName: any): any {
      const var_64 = new Int8Array(0x18); // char [ebp-0x64] (24 bytes, up to [ebp-0x4c])
      const var_4c = new Int8Array(0x16); // char [ebp-0x4c] (22 bytes, up to [ebp-0x36])
      // Stack bytes [ebp-0x36]..[ebp-0x2f]: words [ebp-0x36] (off 0), [ebp-0x34] (off 2), [ebp-0x32] (off 4),
      // and the low half of dword local [ebp-0x30] (off 6), which "%d" into [ebp-0x32] overwrites.
      // UNVERIFIED: initial stack contents are unknown (taken as 0); they matter only if a "%d" conversion fails.
      const frame = new Uint8Array(8);  // stack bytes [ebp-0x36]..[ebp-0x2f]; words read with rd16s (§12b)
      const ref_36 = stackDwordRef(frame, 0); // lea eax, [ebp-0x36]
      const ref_34 = stackDwordRef(frame, 2); // lea eax, [ebp-0x34]
      const ref_32 = stackDwordRef(frame, 4); // lea ecx, [ebp-0x32]

      // 0x4037c2..0x4037ca: push 0x475df0 ("r"); push [ebp+8]; call sub_46af58 (fopen)
      const var_68 = sub_46af58(fileName, 0x475df0);
      this.field_0x16 = 0;          // 0x4037d2..0x4037d5: mov word [this+0x16], 0
      if (!var_68) {                  // 0x4037de: test eax, eax; je 0x403c12
        return 0;                     // 0x403c12: xor eax, eax
      }
      sub_46a3a4(var_68, 0x475e05);   // 0x4037e6..0x4037ec: fscanf(fp, "%*[^\n]\n")
      // 0x4037f1..0x403801: fscanf(fp, "%20s %d\n", [ebp-0x64], &[ebp-0x36])
      sub_46a3a4(var_68, 0x475dfc, var_64, ref_36);
      // 0x403806..0x403816: fscanf(fp, "%20s %d\n", [ebp-0x4c], &[ebp-0x34])
      sub_46a3a4(var_68, 0x475dfc, var_4c, ref_34);
      // 0x40381e..0x403831: strcmp([ebp-0x64], "XDIM" @0x475df7); jne 0x403c12
      if (sub_4691c0(var_64, 0x475df7) !== 0) {
        return 0;
      }
      // 0x403837..0x40384a: strcmp([ebp-0x4c], "YDIM" @0x475df2); jne 0x403c12
      if (sub_4691c0(var_4c, 0x475df2) !== 0) {
        return 0;
      }
      const ax = rd16s(frame, 2);             // 0x403850: mov ax, word [ebp-0x34]
      if (rd16s(frame, 0) !== ax) {           // 0x403854: cmp word [ebp-0x36], ax; jne 0x403c12
        return 0;
      }
      // 0x40385e..0x403870: ecx = 0x20; cmp word [ebp-0x36], cx; jl; cmp ax, cx; jl (signed 16)
      if (rd16s(frame, 0) < 0x20) {
        return 0;
      }
      if (ax < 0x20) {
        return 0;
      }
      // 0x403876..0x403885: mov cl, -0x38 (cx = 0xc8); cmp word [ebp-0x36], cx; jg; cmp ax, cx; jg (signed 16)
      if (rd16s(frame, 0) > 0xc8) {
        return 0;
      }
      if (ax > 0xc8) {
        return 0;
      }
      this.field_0x12 = rd16s(frame, 0);    // 0x40388b..0x403895: mov word [this+0x12], word [ebp-0x36] (XDIM)
      this.field_0x10 = rd16s(frame, 2);    // 0x403898..0x4038a2: mov word [this+0x10], word [ebp-0x34] (YDIM)
      // 0x4038a5..0x4038b7: fscanf(fp, "%20s\n", [ebp-0x64])
      sub_46a3a4(var_68, 0x475e14, var_64);
      // 0x4038bf..0x4038d2: strcmp([ebp-0x64], "BLOCKS" @0x475e0d); jne 0x403c12
      if (sub_4691c0(var_64, 0x475e0d) !== 0) {
        return 0;
      }
      // 0x4038d8..0x4038e7: eax = movsx [+0x10] * movsx [+0x12] (mul edi, low 32 bits); push eax; call sub_46a378
      // operator new(n) @0x4038e7: raw buffer (§12c). The original has no NULL check after it (0x4038ec: mov esi, eax).
      const esi = new Uint8Array(Math.imul(this.field_0x10, this.field_0x12) >>> 0);
      let ebx: any = 0;                    // 0x4038ee: xor ebx, ebx
      // 0x4038f3..0x403903: eax = movsx [+0x12] * movsx [+0x10] (imul); cmp eax, ebx; jle 0x403927 (signed)
      if (Math.imul(this.field_0x12, this.field_0x10) > ebx) {
        let edi: any = 0;                  // 0x40390e: mov edi, esi (index into the buffer)
        do {
          esi[edi] = 0;               // 0x403910: mov byte [edi], 0
          edi++;                      // 0x403913: inc edi
          ebx++;                      // 0x403914: inc ebx
          // 0x403915..0x403925: imul movsx [+0x12], movsx [+0x10]; cmp eax, ebx; jg 0x403910
        } while (Math.imul(this.field_0x12, this.field_0x10) > ebx);
      }
      wr16(frame, 0, 0);         // 0x403927: mov word [ebp-0x36], 0
      // 0x40392d..0x403948: [ebp-0x28] = &this->+0x10; [ebp-0x24] = &this->+0x12; ebx = &this->+0x16; edi = &this->+0x1e

      // ---- BLOCKS loop (0x40394b) ----
      for (;;) {
        // 0x40394b..0x403954: ecx = 0xffffffff; cmp word [ebp-0x36], cx; je 0x403969
        if (rd16s(frame, 0) === -1) {
          break;
        }
        // 0x403956..0x403963: push fp; call sub_404b90 (feof); test eax, eax; je 0x403a57
        if (sub_404b90(var_68) !== 0) {
          break;                      // falls through to 0x403969
        }
        // 0x403a57..0x403a6b: fscanf(fp, "%d %d %d\n", &[ebp-0x36], &[ebp-0x34], &[ebp-0x32])
        sub_46a3a4(var_68, 0x475e26, ref_36, ref_34, ref_32);
        // 0x403a73: cmp word [ebp-0x36], -1; je 0x403969
        if (rd16s(frame, 0) === -1) {
          break;
        }
        // 0x403a7e..0x403a87: call sub_4207d0; cmp ax, word [ebp-0x32]; jle 0x403c12 (signed 16)
        if (lo16s(sub_4207d0()) <= rd16s(frame, 4)) {
          return 0;
        }
        const cx = rd16s(frame, 0);           // 0x403a8d: mov cx, word [ebp-0x36]
        if (cx < 0) {                 // 0x403a91..0x403a96: cmp cx, 0; js 0x403c12
          return 0;
        }
        if (rd16s(frame, 2) < 0) {            // 0x403a9c..0x403aa0: cmp word [ebp-0x34], 0; js 0x403c12
          return 0;
        }
        // 0x403aa6..0x403ab7: edx = movsx cx (saved by push/pop around the call); push dword [ebp-0x32];
        // call sub_4207e0 (reads word [ebp+8] @0x4207e3 — X1 narrow); cwde; edx += eax
        let edx: any = cx + lo16s(sub_4207e0(rd16s(frame, 4)));
        // 0x403ab9..0x403ac2: movsx ecx, word [this+0x12]; cmp edx, ecx; jg 0x403c12 (signed)
        if (edx > this.field_0x12) {
          return 0;
        }
        // 0x403ac8..0x403ada: ecx = movsx word [ebp-0x34] (push/pop saved); push dword [ebp-0x32];
        // call sub_4207f3 (reads word [ebp+8] @0x4207f6 — X1 narrow); cwde; ecx += eax
        const ecx2 = rd16s(frame, 2) + lo16s(sub_4207f3(rd16s(frame, 4)));
        // 0x403adc..0x403ae5: movsx edx, word [this+0x10]; cmp ecx, edx; jg 0x403c12 (signed)
        if (ecx2 > this.field_0x10) {
          return 0;
        }
        // 0x403aeb..0x403aff: push dword [ebp-0x34]; push dword [ebp-0x36]; push dword [this+0x10];
        // push dword [this+0x12]; push esi; push dword [ebp-0x32]; call sub_420806 (cdecl, 6 slots, add esp,0x18).
        // sub_420806 reads s0/s2/s4/s5 as words (0x42083d, 0x42082f, 0x420836, 0x42082b) and never reads s3 — X1 narrow.
        // 0x403b07: test ax, ax; je 0x403c12
        if (lo16u(sub_420806(rd16s(frame, 4), esi, this.field_0x12, this.field_0x10, rd16s(frame, 0), rd16s(frame, 2))) === 0) {
          return 0;
        }
        // 0x403b10..0x403b1f: idx = movsx word [this+0x16]; word [this + idx*6 + 0x1e] = word [ebp-0x36]
        this.field_0x1e[this.field_0x16].field_0x0 = rd16s(frame, 0);
        // 0x403b24..0x403b30: word [this+0x1e + idx*6 + 2] = word [ebp-0x34]
        this.field_0x1e[this.field_0x16].field_0x2 = rd16s(frame, 2);
        // 0x403b35..0x403b41: word [this+0x1e + idx*6 + 4] = word [ebp-0x32]
        this.field_0x1e[this.field_0x16].field_0x4 = rd16s(frame, 4);
        this.field_0x16 = ((this.field_0x16 + 1) << 16) >> 16; // 0x403b46: inc word [this+0x16]
        // 0x403b49..0x403b51: mov cx, word [this+0x16]; cmp cx, 0x1388; jl 0x40394b (signed 16)
        if (this.field_0x16 < 0x1388) {
          continue;
        }
        return 0;                     // 0x403b57: jmp 0x403c12
      }

      // ---- 0x403969: every grid cell must be covered ----
      ebx = 0;                        // 0x403969: xor ebx, ebx
      // 0x40396b..0x403972: cmp word [this+0x12], bx; jle 0x4039be (signed 16)
      if (this.field_0x12 > ebx) {
        // 0x403974..0x403980: [ebp-0x20] = &this->+0x10; [ebp-0x1c] = &this->+0x12
        do {
          let edx: any = 0;                // 0x403983: xor edx, edx
          // 0x403985..0x40398b: cmp word [this+0x10], dx; jle 0x4039b3 (signed 16)
          if (this.field_0x10 > edx) {
            do {
              // 0x403999..0x4039a5: ecx = movsx [+0x12] * edx + esi; cmp byte [ecx+ebx], 0; je 0x403c12
              if (esi[(Math.imul(this.field_0x12, edx) + ebx) | 0] === 0) {
                return 0;
              }
              edx++;                  // 0x4039ab: inc edx
              // 0x4039ac..0x4039b1: movsx ecx, word [this+0x10]; cmp ecx, edx; jg 0x403999
            } while (this.field_0x10 > edx);
          }
          ebx++;                      // 0x4039b3: inc ebx
          // 0x4039b4..0x4039bc: movsx ecx, word [this+0x12]; cmp ecx, ebx; jg 0x403983
        } while (this.field_0x12 > ebx);
      }
      // 0x4039be..0x4039ca: fscanf(fp, "%20s\n", [ebp-0x64])
      sub_46a3a4(var_68, 0x475e14, var_64);
      // 0x4039d2..0x4039e5: strcmp([ebp-0x64], "STARTPOINTS" @0x475e1a); jne 0x403c12
      if (sub_4691c0(var_64, 0x475e1a) !== 0) {
        return 0;
      }
      wr16(frame, 0, 0);         // 0x4039eb: mov word [ebp-0x36], 0
      // 0x4039f1..0x403a09: [ebp-0x18] = &this->+0x12; edi = &this->+0x1a; [ebp-0x14] = &this->+0x754e

      // ---- STARTPOINTS loop (0x403a0c) ----
      for (;;) {
        // 0x403a0c..0x403a15: ecx = 0xffffffff; cmp word [ebp-0x36], cx; je 0x403a2a
        if (rd16s(frame, 0) === -1) {
          break;
        }
        // 0x403a17..0x403a24: push fp; call sub_404b90 (feof); test eax, eax; je 0x403b5c
        if (sub_404b90(var_68) !== 0) {
          break;                      // falls through to 0x403a2a
        }
        // 0x403b5c..0x403b6c: fscanf(fp, "%d %d\n", &[ebp-0x36], &[ebp-0x34])
        sub_46a3a4(var_68, 0x475e30, ref_36, ref_34);
        const cx = rd16s(frame, 0);           // 0x403b74: mov cx, word [ebp-0x36]
        if (cx === -1) {              // 0x403b78: cmp cx, -1; je 0x403a2a
          break;
        }
        if (cx < 0) {                 // 0x403b82..0x403b87: cmp cx, 0; js 0x403c12
          return 0;
        }
        const ax2 = rd16s(frame, 2);          // 0x403b8d: mov ax, word [ebp-0x34]
        if (ax2 < 0) {                // 0x403b91..0x403b94: cmp ax, 0; js 0x403c12
          return 0;
        }
        // 0x403b96..0x403ba0: mov bx, word [this+0x12]; cmp bx, cx; jle 0x403c12 (signed 16)
        if (this.field_0x12 <= cx) {
          return 0;
        }
        // 0x403ba2..0x403ba9: mov dx, word [this+0x10]; cmp dx, ax; jle 0x403c12 (signed 16)
        if (this.field_0x10 <= ax2) {
          return 0;
        }
        // 0x403bab..0x403bba: eax = movsx [ebp-0x34]; [ebp-0x8] = eax; eax = eax * movsx [this+0x12] (imul) + esi
        const var_8 = rd16s(frame, 2);
        // 0x403bbc..0x403bc6: edx = movsx cx; [ebp-0x4] = edx; cmp byte [eax+edx], 0x52 ('R'); je 0x403c12
        const var_4 = cx;
        if (esi[(Math.imul(var_8, this.field_0x12) + var_4) | 0] === 0x52) {
          return 0;
        }
        // 0x403bc8..0x403bd9: eax = [ebp-0x8] * movsx [this+0x12] + esi; dl = byte [eax + [ebp-0x4]]
        const dl = esi[(Math.imul(var_8, this.field_0x12) + var_4) | 0];
        if (dl === 0x46) {            // 0x403bdc: cmp dl, 0x46 ('F'); je 0x403c12
          return 0;
        }
        if (dl === 0x53) {            // 0x403be1: cmp dl, 0x53 ('S'); je 0x403c12
          return 0;
        }
        if (dl === 0x47) {            // 0x403be6: cmp dl, 0x47 ('G'); je 0x403c12
          return 0;
        }
        // 0x403beb..0x403bf1: edx = movsx word [this+0x1a]; word [this+0x754e + 4*edx] = cx
        this.field_0x754e[this.field_0x1a].field_0x0 = cx;
        // 0x403bf5..0x403bfc: word [this+0x754e + 4*edx + 2] = word [ebp-0x34]
        this.field_0x754e[this.field_0x1a].field_0x2 = rd16s(frame, 2);
        this.field_0x1a = ((this.field_0x1a + 1) << 16) >> 16; // 0x403c01: inc word [this+0x1a]
        // 0x403c04..0x403c0c: mov cx, word [this+0x1a]; cmp cx, 0xc8; jl 0x403a0c (signed 16)
        if (this.field_0x1a < 0xc8) {
          continue;
        }
        return 0;                     // falls into 0x403c12
      }

      // ---- 0x403a2a: success check ----
      // 0x403a2a..0x403a32: cmp word [this+0x1a], 1; jl 0x403c12 (signed 16)
      if (this.field_0x1a < 1) {
        return 0;
      }
      sub_46af0c(esi);                // 0x403a38..0x403a39: push esi; call operator delete
      sub_46ae64(var_68);             // 0x403a3e..0x403a41: push fp; call fclose
      return 1;                       // 0x403a49: mov eax, 0x1
    }

    // Port of sub_403c20 — PseudoC-result/sub_403c20.c; ghidra fcn.00403c20.c (absent); disasm 0x403c20
    // vtable slot +0x4c (Write); thiscall (this, s0 = stream), ret 4 (0x403c79).
    // Stream slot +0x0c writes an int16, slot +0x10 an int32 (ControlsCommands.md §2.1 +0x7870/+0x7874).
    writeToStream(stream: any): any {
      // Argument-widening pushes of int16 fields (layout tags i32-arg) — X1 narrow values.
      stream.writeInt16(this.field_0x14);   // 0x403c2a..0x403c31: push dword [esi+0x14]; call [vt+0xc]
      stream.writeInt16(this.field_0x12);   // 0x403c34..0x403c3b: push dword [esi+0x12]; call [vt+0xc]
      stream.writeInt16(this.field_0x10);   // 0x403c3e..0x403c45: push dword [esi+0x10]; call [vt+0xc]
      stream.writeInt16(this.field_0x16);   // 0x403c48..0x403c4f: push dword [esi+0x16]; call [vt+0xc]
      stream.writeInt16(this.field_0x1a);   // 0x403c52..0x403c59: push dword [esi+0x1a]; call [vt+0xc]
      stream.writeInt16(this.field_0x7870); // 0x403c5c..0x403c66: push dword [esi+0x7870]; call [vt+0xc]
      stream.writeInt32(this.field_0x7874); // 0x403c69..0x403c73: push dword [esi+0x7874]; call [vt+0x10]
      // 0x403c76..0x403c79: eax not set by this function (holds the last stream call's eax): original returns stale eax
      return;
    }

    // Port of sub_403c80 — PseudoC-result/sub_403c80.c; ghidra fcn.00403c80.c (absent); disasm 0x403c80
    // vtable slot +0x48 (Read); thiscall (this, s0 = stream), ret 4 (0x403cea).
    // Stream slot +0x10 reads an int16 into *ptr, slot +0x14 an int32 (ControlsCommands.md §2.1).
    readFromStream(stream: any): any {
      stream.vt10(ref(this, 'field_0x14')); // 0x403c8b..0x403c93: push &this->+0x14; call [vt+0x10]
      stream.vt10(ref(this, 'field_0x12')); // 0x403c96..0x403c9e: push &this->+0x12; call [vt+0x10]
      stream.vt10(ref(this, 'field_0x10')); // 0x403ca1..0x403ca9: push &this->+0x10; call [vt+0x10]
      stream.vt10(ref(this, 'field_0x16')); // 0x403cac..0x403cb4: push &this->+0x16; call [vt+0x10]
      stream.vt10(ref(this, 'field_0x1a')); // 0x403cb7..0x403cbf: push &this->+0x1a; call [vt+0x10]
      // [ebp-0x4]: dword stack slot reserved by `push eax` at 0x403c83 (initially the caller's eax).
      // UNVERIFIED: initial content unknown (taken as 0); only its low word is read back after the int16 read.
      const var_4 = localRef(0);
      stream.vt10(var_4);   // 0x403cc2..0x403cca: lea ecx, [ebp-0x4]; push ecx; call [vt+0x10]
      this.field_0x7870 = (var_4.get() << 16) >> 16; // 0x403ccd..0x403cd1: movsx ecx, word [ebp-0x4]; mov dword [esi+0x7870], ecx
      stream.vt14(ref(this, 'field_0x7874')); // 0x403cd7..0x403ce2: push &this->+0x7874; call [vt+0x14]
      // 0x403ce5..0x403cea: eax not set by this function (holds the last stream call's eax): original returns stale eax
      return;
    }

    // Port of sub_404af0 — PseudoC-result/sub_404af0.c; ghidra fcn.00404af0.c (absent); disasm 0x404af0
    // vtable slot +0x7c; thiscall (this) only; plain ret (0x404b01).
    /** Returns the map YDIM (+0x10). */
    getMapHeight(): any {
      return this.field_0x10;         // 0x404afa: mov ax, word [eax+0x10] — ax-only return (upper eax = this's upper half)
    }

    // Port of sub_404b10 — PseudoC-result/sub_404b10.c; ghidra fcn.00404b10.c (absent); disasm 0x404b10
    // vtable slot +0x80; thiscall (this) only; plain ret (0x404b21).
    /** Returns the map XDIM (+0x12). */
    getMapWidth(): any {
      return this.field_0x12;         // 0x404b1a: mov ax, word [eax+0x12] — ax-only return
    }

    // Port of sub_404b30 — PseudoC-result/sub_404b30.c; ghidra fcn.00404b30.c (absent); disasm 0x404b30
    // vtable slot +0x84; thiscall (this) only; plain ret (0x404b41).
    /** Returns the number of start points (+0x1a). */
    getStartPointCount(): any {
      return this.field_0x1a;         // 0x404b3a: mov ax, word [eax+0x1a] — ax-only return
    }

    // Port of sub_403cf0 — PseudoC-result/sub_403cf0.c; ghidra fcn.00403cf0.c; disasm 0x403cf0
    // default ctor (factory); thiscall (this) only; plain ret (0x403d45).
    /** Default constructor (CControl_Id01). */
    initControlId01Default(): any {
      this.initFactoryObject();                // 0x403cf6..0x403cf8: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);         // 0x403cfd: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id01);         // 0x403d03: mov dword [ebx], 0x475e3c (CControl_Id01)
      this.field_0x8 = 0;              // 0x403d09: mov dword [ebx+0x8], 0
      this.field_0x16 = 0;             // 0x403d12: mov word [ebx+0x16], ax (ax = 0)
      this.field_0x18 = 0;             // 0x403d16: mov word [ebx+0x18], ax
      this.field_0x1a = 0;             // 0x403d1a: mov word [ebx+0x1a], ax
      this.field_0x1c = 0;             // 0x403d1e: mov word [ebx+0x1c], ax
      // 0x403d22..0x403d2f: call sub_46a388; mov ecx, 0x8000; cdq; idiv ecx; mov word [ebx+0x14], dx
      this.field_0x14 = (((sub_46a388() | 0) % 0x8000) << 16) >> 16;
      this.field_0x7870 = 0;           // 0x403d33..0x403d35: mov dword [ebx+0x7870], 0
      this.field_0x7874 = 0;           // 0x403d3b: mov dword [ebx+0x7874], 0
      return this;                     // 0x403d41: mov eax, ebx
    }

    // Port of sub_403d46 — PseudoC-result/sub_403d46.c; ghidra fcn.00403d46.c; disasm 0x403d46
    // ctor; thiscall (this, s0 = world, s1 = -> +0x7874, s2 = -> +0x7870), ret 0xc (0x403d9e).
    /** Constructor (CControl_Id01). */
    initControlId01(world: any, x7874: any, x7870: any): any {
      this.initFactoryObject();                // 0x403d4c..0x403d4e: ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);         // 0x403d53: mov dword [ebx], 0x475ec4 (CControl)
      setClass(this, CControl_Id01);         // 0x403d59: mov dword [ebx], 0x475e3c (CControl_Id01)
      this.field_0x8 = world;           // 0x403d5f..0x403d62: mov dword [ebx+0x8], [ebp+8]
      this.field_0x16 = 0;             // 0x403d67: mov word [ebx+0x16], ax (ax = 0)
      this.field_0x18 = 0;             // 0x403d6b: mov word [ebx+0x18], ax
      this.field_0x1a = 0;             // 0x403d6f: mov word [ebx+0x1a], ax
      this.field_0x1c = 0;             // 0x403d73: mov word [ebx+0x1c], ax
      // 0x403d77..0x403d84: call sub_46a388; mov ecx, 0x8000; cdq; idiv ecx; mov word [ebx+0x14], dx
      this.field_0x14 = (((sub_46a388() | 0) % 0x8000) << 16) >> 16;
      this.field_0x7870 = x7870 | 0;    // 0x403d88..0x403d8b: mov dword [ebx+0x7870], [ebp+0x10]
      this.field_0x7874 = x7874 | 0;    // 0x403d91..0x403d94: mov dword [ebx+0x7874], [ebp+0xc]
      return this;                     // 0x403d9a: mov eax, ebx
    }

    vt6c(...args: any[]): any { return (this as any).buildCity(...args); }   // call sites not yet resolved

    vt70(...args: any[]): any { return (this as any).loadMapFile(...args); }   // call sites not yet resolved

    vt74(...args: any[]): any { return (this as any).appendBlockRecords(...args); }   // call sites not yet resolved

    vt7c(...args: any[]): any { return (this as any).getMapHeight(...args); }   // call sites not yet resolved

    vt80(...args: any[]): any { return (this as any).getMapWidth(...args); }   // call sites not yet resolved

    vt84(...args: any[]): any { return (this as any).getStartPointCount(...args); }   // call sites not yet resolved
}

