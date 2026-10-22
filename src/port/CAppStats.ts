// CAppStats — embedded struct at CApp+0xe8b8, size 0x1f18, no vtable (CApp.md §5).
// Per-player history graphs: player names, player pointers and three int32[20][31] sample tables.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { idiv32 } from "../runtime/mem.js";
import { strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// CAppStats has no vtable; its member functions are methods of this class (create one with new CAppStats()).
export class CAppStats {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_43ddf0 — PseudoC-result/sub_43ddf0.c; ghidra fcn.0043ddf0.c; disasm 0x43ddf0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Returns dword [this + 4*k + 0x1f04] (no bound check).
    // The dword sequence at +0x1f04 is field_0x1f04, field_0x1f08, field_0x1f0c, field_0x1f10, field_0x1f14
    // (CApp.md §5.1). All callers (sub_43ccd0 @0x43d2c6, 0x43d4ff, 0x43d5fb, 0x43d6c5, 0x43d6d7, 0x43d98c,
    // 0x43db3c) push k = 0 or 1.
    /** Returns header counter k (0 = tracked player count, 1 = current sample column, ...). */
    getCounter(index: any): any {
      // 0x43ddf4..0x43ddfa: mov [ebp-4], ecx; mov eax, [ebp+8]; mov ecx, [ebp-4]
      // 0x43ddfd: mov eax, [ecx + 4*eax + 0x1f04]
      switch (index) {
        case 0: return this.playerCount;   // +0x1f04
        case 1: return this.sampleColumn;   // +0x1f08
        case 2: return this.samplesPerColumn;   // +0x1f0c
        case 3: return this.columnSamples;   // +0x1f10
        case 4: return this.lastSampleTick;   // +0x1f14
        default:
          // UNVERIFIED: k outside 0..4 reads before +0x1f04 (into the +0x1554 table) or past the end of
          // CAppStats (0x1f18); no caller passes such k (all push 0 or 1).
          throw new Error('UNVERIFIED sub_43ddf0: index ' + index + ' outside the +0x1f04..+0x1f14 dwords');
      }
    }

    // Port of sub_43de10 — PseudoC-result/sub_43de10.c; ghidra fcn.0043de10.c; disasm 0x43de10
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = row i, s1 = column j. Returns +0xba4[i][j].
    /** Returns the recorded net-income sample for a player at a history column. */
    getIncomeSample(playerIndex: any, sampleIndex: any): any {
      // 0x43de17..0x43de20: eax = i*0x7c + 4*j
      return this.incomeHistory[playerIndex][sampleIndex];  // 0x43de26: mov eax, [eax + ecx + 0xba4]
    }

    // Port of sub_43de40 — PseudoC-result/sub_43de40.c; ghidra fcn.0043de40.c; disasm 0x43de40
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = row i, s1 = column j. Returns +0x1f4[i][j].
    /** Returns the recorded cash sample for a player at a history column. */
    getCashSample(playerIndex: any, sampleIndex: any): any {
      // 0x43de47..0x43de50: eax = i*0x7c + 4*j
      return this.cashHistory[playerIndex][sampleIndex];  // 0x43de56: mov eax, [eax + ecx + 0x1f4]
    }

    // Port of sub_43de70 — PseudoC-result/sub_43de70.c; ghidra fcn.0043de70.c; disasm 0x43de70
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = row i, s1 = column j. Returns +0x1554[i][j].
    /** Returns the recorded unit-count sample for a player at a history column. */
    getUnitCountSample(playerIndex: any, sampleIndex: any): any {
      // 0x43de77..0x43de80: eax = i*0x7c + 4*j
      return this.unitCountHistory[playerIndex][sampleIndex]; // 0x43de86: mov eax, [eax + ecx + 0x1554]
    }

    // Port of sub_43dea0 — PseudoC-result/sub_43dea0.c; ghidra fcn.0043dea0.c; disasm 0x43dea0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Returns this + 0x15*i = &name[i] (char[0x15] row).
    /** Returns the stored name buffer of a tracked player. */
    getPlayerName(playerIndex: any): any {
      // 0x43dea7..0x43dead: mov eax, [ebp+8]; imul eax, eax, 0x15; add eax, [ebp-4]
      return this.playerNames[playerIndex];
    }

    // Port of sub_460b20 — PseudoC-result/sub_460b20.c; ghidra fcn.00460b20.c; disasm 0x460b20
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: resets all history tables; returns this. */
    initStats(): any {
      this.resetStats();                     // 0x460b27..0x460b2a: mov ecx, [ebp-4]; call sub_460b36
      return this;                          // 0x460b2f: mov eax, [ebp-4]
    }

    // Port of sub_460b36 — PseudoC-result/sub_460b36.c; ghidra fcn.00460b36.c; disasm 0x460b36
    // Reset. __fastcall (ecx = this), plain ret. eax at return = the GetTickCount value (0x460b76).
    /** Clears all sample tables, players and names, resets counters and the sample timer. */
    resetStats(): any {
      let edi: any = 0;                          // 0x460b3f: mov edi, esi (row index of the char[0x15] name table)
      let var_4: any = 0;                        // 0x460b41..0x460b47: [ebp-4] = &esi.field_0x1a4[0] (index)
      let ebx: any = 0;                          // 0x460b4a: xor ebx, ebx (row byte offset, step 0x7c)
      // 0x460b4c: jmp 0x460bba
      for (;;) {
        // 0x460bba..0x460be0: inner loop, edx = 0..0x78 step 4 (unsigned jb 0x7c), ecx = 0
        const r = (ebx / 0x7c) | 0;         // row of the int32[20][31] tables (ebx = r*0x7c)
        let edx: any = 0;                        // 0x460bba: xor edx, edx
        do {
          this.cashHistory[r][edx >>> 2] = 0;    // 0x460bc4: mov [eax + 0x1f4], ecx
          this.unitCountHistory[r][edx >>> 2] = 0;   // 0x460bca: mov [eax + 0x1554], ecx
          this.incomeHistory[r][edx >>> 2] = 0;    // 0x460bd0: mov [eax + 0xba4], ecx
          edx = (edx + 4) | 0;              // 0x460bd6..0x460bdb: mov eax, 4; add edx, eax
        } while ((edx >>> 0) < 0x7c);       // 0x460bdd..0x460be0: cmp edx, 0x7c; jb 0x460bbc
        // 0x460be2: jmp 0x460b88
        // 0x460b8b: mov dword [edx], 0xffffffff — sentinel -1 in a pointer slot (not NULL)
        this.players[var_4] = -1;
        // 0x460b91..0x460b99: push ecx (= 0, from 0x460bbc); push 0xf; mov ecx, 0x4a0cc0; call sub_467000
        const eax = G.data_4a0cc0.getString(0xf, 0);
        strcpy(this.playerNames[edi], eax); // 0x460b9e..0x460ba0: push eax; push edi; call strcpy
        edi = (edi + 1) | 0;                // 0x460ba5: add edi, 0x15
        var_4 = (var_4 + 1) | 0;            // 0x460ba8: add dword [ebp-4], 4
        ebx = (ebx + 0x7c) | 0;             // 0x460bac: add ebx, 0x7c
        // 0x460baf: add esp, 8
        if ((ebx >>> 0) >= 0x9b0) break;    // 0x460bb2..0x460bb8: cmp ebx, 0x9b0; jae 0x460b4e
      }
      this.playerCount = 0;                 // 0x460b4e: mov dword [esi+0x1f04], 0
      this.sampleColumn = 0;                 // 0x460b58: mov dword [esi+0x1f08], 0
      this.samplesPerColumn = 1;                 // 0x460b62: mov dword [esi+0x1f0c], 1
      this.columnSamples = 0;                 // 0x460b6c: mov dword [esi+0x1f10], 0
      const tick = readTickCount();            // 0x460b76: call sub_408b87 (GetTickCount)
      this.lastSampleTick = tick | 0;          // 0x460b7b: mov [esi+0x1f14], eax
      return tick;                          // 0x460b87: ret (eax = GetTickCount result)
    }

    // Port of sub_460be4 — PseudoC-result/sub_460be4.c; ghidra fcn.00460be4.c; disasm 0x460be4
    // Update. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = world (CWorld). _abi.json returns "none".
    /** Registers players once, then every 30 s samples cash, income and units, compacting when full. */
    recordSamples(world: any): any {
      if (world === 0) {                     // 0x460bf0..0x460bf4: cmp dword [ebp+8], 0; je 0x460d5e
        return; // eax not set: original returns caller's stale eax
      }
      if (world.getLocalPlayer() === 0) {         // 0x460bfa..0x460c04: mov ecx, [ebp+8]; call sub_43c184; test eax, eax; je 0x460d5e
        return; // eax not set by this function on this path (eax = sub_43c184 result 0)
      }
      const var_4c = world.getCategoryList(0x2); // 0x460c0a..0x460c14: push 2; mov ecx, [ebp+8]; call sub_43aef0; mov [ebp-0x4c], eax
      let var_50: any;
      // 0x460c17..0x460c23: ecx = &var_54.field_0x1f04 ([ebp-0x14]); cmp dword [ecx], 0
      if (this.playerCount === 0) {      // 0x460c26: jne 0x460cce
        const al = world.getSyncPhase();        // 0x460c2c..0x460c2f: mov ecx, [ebp+8]; call sub_414ba0
        if (((al << 24) >> 24) < 0x2) {     // 0x460c34..0x460c36: cmp al, 2; jl 0x460d5e (signed byte)
          return; // eax not set by this function on this path (eax = sub_414ba0 result)
        }
        this.playerCount = 1;            // 0x460c3c..0x460c3f: mov eax, [ebp-0x14]; mov dword [eax], 1
        this.players[0] = world.getLocalPlayer(); // 0x460c45..0x460c50: call sub_43c184; mov [ecx+0x1a4], eax
        const ebx = world.getLocalPlayer();       // 0x460c56..0x460c5e: call sub_43c184; mov ebx, eax
        const name0 = ebx.getName(); // 0x460c60..0x460c64: mov ecx, ebx; call [vt+0x74]
        strcpy(this.playerNames[0], name0); // 0x460c67..0x460c70: push eax; push [ebp-0x54]; call strcpy; add esp, 8
        var_50 = var_4c.seek(0x4, 0x0); // 0x460c73..0x460c7c: push 0; push 4; mov ecx, [ebp-0x4c]; call [vt+0]
        // 0x460c7e..0x460c83: test eax, eax; mov [ebp-0x50], eax; je 0x460cce
        if (var_50 !== 0) {
          // 0x460c85..0x460c8e: ebx = &var_54.field_0x1a4[0]; esi = &var_54.field_0x1f04
          do {
            // 0x460c91..0x460c96: mov ecx, [ebx]; cmp ecx, [ebp-0x50]; je 0x460cbc
            if (this.players[0] !== var_50) {
              this.players[this.playerCount] = var_50; // 0x460c98..0x460c9d: mov [ebx + 4*edx], ecx
              const name = var_50.getName();          // 0x460ca0..0x460ca5: call [vt+0x74]
              // 0x460ca8..0x460cb2: push eax; ecx = [esi]*0x15 + this; push ecx; call strcpy
              strcpy(this.playerNames[this.playerCount], name);
              this.playerCount = (this.playerCount + 1) | 0; // 0x460cb7: inc dword [esi]
              // 0x460cb9: add esp, 8
            }
            var_50 = var_4c.seek(0x5, 0x0); // 0x460cbc..0x460cc5: push 0; push 5; mov ecx, [ebp-0x4c]; call [vt+0]
          } while (var_50 !== 0);           // 0x460cc7..0x460ccc: test eax, eax; mov [ebp-0x50], eax; jne 0x460c91
        }
      }
      // 0x460cce..0x460ce4: call sub_408b87; edx = [this+0x1f14] + 0x7530; cmp eax, edx; jle 0x460d5e (signed)
      // GetTickCount is unsigned; cmp/jle is a signed 32-bit compare, so the result is read as int32
      if (!((readTickCount() | 0) > ((this.lastSampleTick + 0x7530) | 0))) {
        return; // eax not set by this function on this path (eax = sub_408b87 result)
      }
      this.lastSampleTick = readTickCount() | 0; // 0x460ce6..0x460cee: call sub_408b87; mov [ecx+0x1f14], eax
      if (this.sampleColumn > 0x1e) {     // 0x460cf4..0x460cfb: cmp dword [ecx+0x1f08], 0x1e; jle 0x460d26 (signed)
        if (this.playerCount > 0) {      // 0x460cfd..0x460d05: xor eax, eax; cmp [ecx+0x1f04], eax; jg 0x460d67
          // 0x460d67..0x460d91: [ebp-0x44] = this+0x1f4; [ebp-0x40] = this+0x1554; [ebp-0x3c] = this+0xba4;
          //                     [ebp-0x38] = &this.field_0x1f04
          let ebx: any = 0;                      // 0x460d94: mov ebx, eax (row byte offset, step 0x7c)
          do {
            const r = (ebx / 0x7c) | 0;     // row (ebx = r*0x7c)
            let esi: any = 0;                    // 0x460d96: xor esi, esi (source column byte offset, step 8)
            let edi: any = 0;                    // 0x460d98: xor edi, edi (destination column byte offset, step 4)
            do {
              // 0x460d9a..0x460d9e: ecx = ebx + esi + this
              let eax: any = (this.cashHistory[r][esi >>> 2] + this.cashHistory[r][(esi >>> 2) + 1]) | 0; // 0x460da1..0x460da7: mov eax, [ecx+0x1f4]; add eax, [ecx+0x1f8]
              eax = ((eax - (eax >> 31)) | 0) >> 1;   // 0x460dad..0x460db0: cdq; sub eax, edx; sar eax
              // 0x460db2..0x460db6: edx = ebx + edi + this
              this.cashHistory[r][edi >>> 2] = eax; // 0x460db9: mov [edx+0x1f4], eax
              eax = (this.unitCountHistory[r][esi >>> 2] + this.unitCountHistory[r][(esi >>> 2) + 1]) | 0; // 0x460dbf..0x460dc5: mov eax, [ecx+0x1554]; add eax, [ecx+0x1558]
              eax = ((eax - (eax >> 31)) | 0) >> 1;   // 0x460dce..0x460dd1: cdq; sub eax, edx; sar eax
              this.unitCountHistory[r][edi >>> 2] = eax; // 0x460dd6: mov [edx+0x1554], eax
              eax = (this.incomeHistory[r][esi >>> 2] + this.incomeHistory[r][(esi >>> 2) + 1]) | 0; // 0x460ddc..0x460de2: mov eax, [ecx+0xba4]; add eax, [ecx+0xba8]
              eax = ((eax - (eax >> 31)) | 0) >> 1;   // 0x460de8..0x460deb: cdq; sub eax, edx; sar eax
              this.incomeHistory[r][edi >>> 2] = eax; // 0x460df0: mov [ecx+0xba4], eax
              esi = (esi + 8) | 0;          // 0x460df6: add esi, 8
              edi = (edi + 4) | 0;          // 0x460df9: add edi, 4
            } while ((edi >>> 0) < 0x3c);   // 0x460dfc..0x460dff: cmp edi, 0x3c; jb 0x460d9a
            this.cashHistory[r][15] = this.cashHistory[r][30];   // 0x460e01..0x460e09: [eax+0x3c] = [eax+0x78]
            this.unitCountHistory[r][15] = this.unitCountHistory[r][30]; // 0x460e0c..0x460e14
            this.incomeHistory[r][15] = this.incomeHistory[r][30];   // 0x460e17..0x460e1f
            let edx: any = 0x40;                 // 0x460e22: mov edx, 0x40
            do {
              // 0x460e27..0x460e2d: xor eax, eax; ecx = ebx + edx + this
              this.cashHistory[r][edx >>> 2] = 0;  // 0x460e30: mov [ecx+0x1f4], eax
              this.unitCountHistory[r][edx >>> 2] = 0; // 0x460e36: mov [ecx+0x1554], eax
              this.incomeHistory[r][edx >>> 2] = 0;  // 0x460e3c: mov [ecx+0xba4], eax
              edx = (edx + 4) | 0;          // 0x460e42: add edx, 4
            } while ((edx >>> 0) < 0x7c);   // 0x460e45..0x460e48: cmp edx, 0x7c; jb 0x460e27
            ebx = (ebx + 0x7c) | 0;         // 0x460e4a..0x460e4c: mov al, 0x7c (eax was 0); add ebx, eax
            // 0x460e4e..0x460e58: eax = [ebp-0x38] -> field_0x1f04 * 0x7c; cmp eax, ebx; jg 0x460d96 (signed)
          } while (Math.imul(this.playerCount, 0x7c) > ebx);
          // 0x460e5e: jmp 0x460d07
        }
        // 0x460d07..0x460d10: mov eax, [ebp-0x54]; mov ecx, [eax+0x1f0c]; mov [eax+0x1f10], ecx
        this.columnSamples = this.samplesPerColumn;
        this.samplesPerColumn = this.samplesPerColumn << 1; // 0x460d16: shl dword [eax+0x1f0c], 1
        this.sampleColumn = 0xf;          // 0x460d1c: mov dword [eax+0x1f08], 0xf
      }
      // 0x460d26..0x460d31: xor ecx, ecx; cmp [eax+0x1f04], ecx; jg 0x460e63 (signed)
      if (this.playerCount > 0) {
        // 0x460e63..0x460ead: [ebp-0x34] = &field_0x1f10; [ebp-0x30] = &field_0x1f08; [ebp-0x2c] = this+0x1f4;
        //   [ebp-0x28] = this+0xba4; [ebp-0x24] = this+0x1554; [ebp-0x20] = &field_0x1f04;
        //   [ebp-0x18] = &field_0x1a4[0]
        let var_1c: any = 0;                     // 0x460ea2: mov [ebp-0x1c], ecx (row byte offset, step 0x7c)
        let var_18: any = 0;                     // index into field_0x1a4 (pointer [ebp-0x18], step 4)
        do {
          const r = (var_1c / 0x7c) | 0;    // row (var_1c = r*0x7c)
          var_50 = var_4c.seek(0x4, 0x0); // 0x460eb0..0x460eb9: push 0; push 4; mov ecx, [ebp-0x4c]; call [vt+0]
          // 0x460ebb..0x460eca: test eax, eax; mov [ebp-0x50], eax; je 0x460ed0; cmp [var_18], eax; jne 0x460fd1
          if (var_50 !== 0 && this.players[var_18] !== var_50) {
            for (;;) {
              var_50 = var_4c.seek(0x5, 0x0); // 0x460fd1..0x460fda: push 0; push 5; mov ecx, [ebp-0x4c]; call [vt+0]
              if (var_50 === 0) break;      // 0x460fdc..0x460fe1: test eax, eax; mov [ebp-0x50], eax; je 0x460ed0
              if (this.players[var_18] === var_50) break; // 0x460fe7..0x460fef: cmp eax, [ebp-0x50]; jne 0x460fd1; jmp 0x460ed0
            }
          }
          let var_48: any = 0;                   // 0x460ed0: mov dword [ebp-0x48], 0
          // 0x460ed7..0x460ee0: push 0; push 4; push 1; mov ecx, [ebp+8]; call sub_43aef0 (ret 4 pops only the 1)
          const esi = world.getCategoryList(0x1); // 0x460ee5: mov esi, eax
          // 0x460ee7..0x460eeb: mov ecx, esi; call [vt+0] — stack-sharing (§7a): its args are the 4 and 0
          // pushed at 0x460ed9 / 0x460ed7 before the sub_43aef0 call
          let ebx: any = esi.seek(0x4, 0x0);
          // 0x460eed..0x460ef1: mov ebx, eax; test ebx, ebx; jne 0x460ff6
          while (ebx !== 0) {
            // 0x460ff6..0x461000: mov ecx, ebx; call [vt+0x78]; cmp eax, [ebp-0x50]; jne 0x461014
            if (ebx.getOwner() === var_50) {
              // 0x461002..0x46100f: call [vt+0x18c]; cmp eax, 7; je 0x461014
              if (ebx.getUnitType() !== 0x7) {
                var_48 = (var_48 + 1) | 0;  // 0x461011: inc dword [ebp-0x48]
              }
            }
            ebx = esi.seek(0x5, 0x0); // 0x461014..0x46101c: push 0; push 5; mov ecx, esi; call [vt+0]
            // 0x46101e..0x461024: mov ebx, eax; test ebx, ebx; jne 0x460ff6; jmp 0x460ef7
          }
          // UNVERIFIED: if the player search above ended with var_50 = 0, the original calls through a NULL
          // object below (0x460f04 / 0x460f43); ported literally (the JS access throws).
          // 0x460ef7..0x460efd: mov eax, [ebp-0x34]; cmp dword [eax], 0; jne 0x460f3e
          if (this.columnSamples === 0) {
            let eax: any = var_50.getCash(); // 0x460eff..0x460f04: call [vt+0x60]
            // 0x460f07..0x460f15: edx = var_1c + 4*field_0x1f08; mov [edx + this+0x1f4], eax
            this.cashHistory[r][this.sampleColumn] = eax | 0;
            eax = var_50.getNetIncome(); // 0x460f18..0x460f1d: call [vt+0x64]
            // 0x460f20..0x460f2b: edx = var_1c + 4*field_0x1f08; mov [edx + this+0xba4], eax
            this.incomeHistory[r][this.sampleColumn] = eax | 0;
            // 0x460f2e..0x460f39: mov eax, [ebp-0x48]; ecx = var_1c + 4*field_0x1f08; mov [ecx + this+0x1554], eax
            this.unitCountHistory[r][this.sampleColumn] = var_48;
            // 0x460f3c: jmp 0x460faf
          } else {
            let eax: any = var_50.getCash(); // 0x460f3e..0x460f43: call [vt+0x60]
            let edx: any = this.columnSamples;  // 0x460f46..0x460f49: mov ecx, [ebp-0x34]; mov edx, [ecx]
            let col: any = this.sampleColumn;  // 0x460f4b..0x460f56: esi = var_1c + 4*[field_0x1f08] + this+0x1f4
            // 0x460f59..0x460f5f: mov [ebp-0xc], edx; imul edx, [esi]; add eax, edx
            eax = (eax + Math.imul(edx, this.cashHistory[r][col])) | 0;
            // 0x460f61..0x460f68: ecx = [ebp-0xc] + 1; cdq; idiv ecx; mov [esi], eax
            this.cashHistory[r][col] = idiv32(eax, (edx + 1) | 0, 0x460f66);
            eax = var_50.getNetIncome(); // 0x460f6a..0x460f6f: call [vt+0x64]
            edx = this.columnSamples;      // 0x460f72..0x460f75: mov ecx, [ebp-0x34]; mov edx, [ecx]
            col = this.sampleColumn;      // 0x460f77..0x460f7c: esi = var_1c + 4*[ebx] + this+0xba4
            // 0x460f7f..0x460f85: mov [ebp-8], edx; imul edx, [esi]; add eax, edx
            eax = (eax + Math.imul(edx, this.incomeHistory[r][col])) | 0;
            // 0x460f87..0x460f8e: ecx = [ebp-8] + 1; cdq; idiv ecx; mov [esi], eax
            this.incomeHistory[r][col] = idiv32(eax, (edx + 1) | 0, 0x460f8c);
            const var_4 = this.columnSamples; // 0x460f90..0x460f93: mov eax, [ebp-0x34]; mov eax, [eax]
            col = this.sampleColumn;      // 0x460f95..0x460f9a: ecx = var_1c + 4*[ebx] + this+0x1554
            // 0x460f9d..0x460fa3: mov [ebp-4], eax; imul eax, [ecx]; add eax, [ebp-0x48]
            eax = (Math.imul(var_4, this.unitCountHistory[r][col]) + var_48) | 0;
            // 0x460fa6..0x460fad: ebx = [ebp-4] + 1; cdq; idiv ebx; mov [ecx], eax
            this.unitCountHistory[r][col] = idiv32(eax, (var_4 + 1) | 0, 0x460fab);
          }
          // 0x460faf..0x460fb7: mov eax, 0x7c; add [ebp-0x1c], eax; add dword [ebp-0x18], 4
          var_1c = (var_1c + 0x7c) | 0;
          var_18 = (var_18 + 1) | 0;
          // 0x460fbb..0x460fc6: eax = [field_0x1f04] * 0x7c; cmp eax, [ebp-0x1c]; jg 0x460eb0 (signed)
        } while (Math.imul(this.playerCount, 0x7c) > var_1c);
        // 0x460fcc: jmp 0x460d37
      }
      // 0x460d37..0x460d3a: mov eax, [ebp-0x54]; inc dword [eax+0x1f10]
      this.columnSamples = (this.columnSamples + 1) | 0;
      // 0x460d40..0x460d4c: mov ecx, [eax+0x1f10]; cmp ecx, [eax+0x1f0c]; jl 0x460d5e (signed)
      if (this.columnSamples >= this.samplesPerColumn) {
        this.sampleColumn = (this.sampleColumn + 1) | 0; // 0x460d4e: inc dword [eax+0x1f08]
        this.columnSamples = 0;            // 0x460d54: mov dword [eax+0x1f10], 0
      }
      return; // eax not set: original returns caller's stale eax (0x460d5e..0x460d64: ret 4)
    }

    // Port of sub_43dec0 — PseudoC-result/sub_43dec0.c; ghidra fcn.0043dec0.c; disasm 0x43dec0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Returns the player pointer +0x1a4[i].
    /** Returns the player pointer at slot index of the +0x1a4 array. */
    getPlayer(index: any): any {
      return this.players[index];        // 0x43decd: mov eax, [ecx + 4*eax + 0x1a4]
    }
}

