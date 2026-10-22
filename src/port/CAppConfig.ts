// CAppConfig — embedded struct at CApp+0xd450, 0x424 bytes, no vtable (docs/specs/structs/CApp.md §4;
// _layouts.json "CAppConfig"). Persisted to the text file "Capone.config" (path = ro_u32(0x4779ac) → 0x47799c).
// Fields: field_0x0 char[0x14] (Int8Array), field_0x14/0x18 int32, field_0x1c char[0x50]×10 (Array of Int8Array),
// field_0x33c int32, field_0x340 char[0xc], field_0x34c/0x350 int32, field_0x354 int32[5] (Int32Array),
// field_0x368 char[0x50], field_0x3b8/0x3bc int32, field_0x3c0 char[0x50], field_0x410 int16,
// field_0x412 int16[4] (Int16Array), field_0x41a int16[4] (Int16Array).
// No _abi.json existed when this file was written: parameter lists follow the canonical rule of
// _conventions.md §7a, derived from the disassembly (ecx = this → arg1; [ebp+8] → arg2).
// Helper (not an original function): a pointer to a 16-bit slot that the CRT stores a 32-bit "%d" through.
// CApp.md §4.1: each %d conversion in sub_405850 @0x405cac writes a dword at +0x412/+0x414/+0x416/+0x418, so
// the high half lands in the next int16 (for +0x418 that is field_0x41a[0]). Int16Array stores truncate mod 2^16.
//
// CAppConfig_part2.js — CAppConfig (embedded struct at CApp+0xd450, 0x424 bytes, no vtable;
// docs/specs/structs/CApp.md §4; _layouts.json "CAppConfig"), batch B_442190.
// Strict port of: sub_442190, sub_4421b0.
// field_0x1c is char[0x50]×10 (Array of Int8Array(0x50), as zeroInit builds it and CAppConfig_part1.js uses it):
// a pointer to the start of row i (this+0x1c+i*0x50) is that row's Int8Array itself (§12b: pointer to offset 0
// of an element is the element).
// <imports>
import { ro_u8 } from "../runtime/image.js";
import { i16, rd32, ref, ugt, ult, wr32 } from "../runtime/mem.js";
import { sub_469170, sub_4691c0, sub_469210, sub_469274, sub_46950c, sub_46a404, sub_46ae64, sub_46af58, sub_46b2c8, sub_46b340, sub_46b37c } from "./crt.js";
// </imports>

// CAppConfig has no vtable; its member functions are methods of this class. zeroInit(obj, 'CAppConfig') gives an object its prototype.
export class CAppConfig {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_405610 — PseudoC-result/sub_405610.c; ghidra fcn.00405610.c; disasm 0x405610
    // CAppConfig ctor. __thiscall (ecx = this), no stack slots (plain ret 0x405765). Returns this.
    /** Ctor: sets config defaults (name, server IPs, location, volumes, net params). */
    initAppConfig(): any {
      // 0x405619..0x405621: esi = this; push 0x47657c ("Mobster"); push esi; call sub_469210 (strcpy)
      sub_469210(this.field_0x0, 0x47657c);
      this.field_0x14 = 1;                  // 0x405626: mov dword [esi+0x14], 1
      this.field_0x18 = 0;                  // 0x40562d: mov dword [esi+0x18], 0
      this.field_0x33c = 4;                 // 0x405634: mov dword [esi+0x33c], 4
      // 0x40563e..0x405641: ebx = esi+0x1c; edi = esi+0x33c (pointer loop over char[0x50]×10)
      let ebx: any = 0x1c;                       // byte offset of the current element (element index = (ebx-0x1c)/0x50)
      const edi = 0x33c;
      do {
        // 0x40564a..0x40564f: push 0x50; push 0; push ebx; call sub_46b37c (memset)
        sub_46b37c(this.field_0x1c[(ebx - 0x1c) / 0x50], 0, 0x50);
        ebx = (ebx + 0x50) | 0;             // 0x405654: add ebx, 0x50
      } while (ugt(edi, ebx));              // 0x40565a..0x40565c: cmp edi, ebx; ja (unsigned pointer compare)
      sub_469210(this.field_0x1c[0], 0x4765b6);   // 0x40565e..0x405667: strcpy(esi+0x1c, "194.100.92.99")
      sub_469210(this.field_0x1c[1], 0x4765a7);   // 0x40566c..0x405675: strcpy(esi+0x6c, "207.226.185.80")
      sub_469210(this.field_0x1c[2], 0x476598);   // 0x40567a..0x405686: strcpy(esi+0xbc, "194.100.92.102")
      sub_469210(this.field_0x1c[3], 0x47658a);   // 0x40568b..0x405697: strcpy(esi+0x10c, "208.194.67.16")
      sub_469210(this.field_0x340, 0x476584);     // 0x40569c..0x4056a8: strcpy(esi+0x340, "Earth")
      // 0x4056ad..0x4056b8: ecx = 0xf; [esi+0x34c] = ecx; [esi+0x350] = ecx
      this.field_0x34c = 0xf;
      this.field_0x350 = 0xf;
      this.field_0x354[0] = 0x63;           // 0x4056be: mov dword [esi+0x354], 0x63
      this.field_0x354[1] = 0x7d0;          // 0x4056c8..0x4056cd: ecx = 0x7d0; [esi+0x358] = ecx
      this.field_0x354[2] = 0x7d0;          // 0x4056d3: [esi+0x35c] = ecx
      this.field_0x354[3] = 0x5dc;          // 0x4056d9: mov dword [esi+0x360], 0x5dc
      this.field_0x354[4] = 2;              // 0x4056e3: mov dword [esi+0x364], 2
      sub_46b37c(this.field_0x368, 0, 0x50);   // 0x4056ed..0x4056f8: memset(esi+0x368, 0, 0x50)
      this.field_0x3b8 = 0;                 // 0x4056fd: mov dword [esi+0x3b8], 0
      this.field_0x3bc = 0;                 // 0x405707: mov dword [esi+0x3bc], 0
      sub_46b37c(this.field_0x3c0, 0, 0x50);   // 0x405711..0x40571c: memset(esi+0x3c0, 0, 0x50)
      this.field_0x410 = 0x31d9;            // 0x405721: mov word [esi+0x410], 0x31d9
      // 0x40572a..0x40573c: ebx = esi+0x41a; [ebp-4] = edi = esi+0x41a; [ebp-8] = esi+0x422
      let ebx2: any = 0x41a;                     // byte offset of the current word in field_0x41a
      const edi2 = 0x41a;
      const var_8 = 0x422;
      do {
        const edx = (ebx2 - edi2) | 0;      // 0x405742..0x405746: ecx = 0; edx = ebx - edi
        this.field_0x412[edx >> 1] = 0;     // 0x405748: mov word [edx+esi+0x412], cx
        this.field_0x41a[(ebx2 - 0x41a) >> 1] = 0; // 0x405750: mov word [ebx], cx
        ebx2 = (ebx2 + 2) | 0;              // 0x405753: add ebx, 2
      } while (ugt(var_8, ebx2));           // 0x405756..0x40575b: ecx = [ebp-8]; cmp ecx, ebx; ja (unsigned)
      return this;                          // 0x40575d: mov eax, esi
    }

    // Port of sub_405770 — PseudoC-result/sub_405770.c; ghidra fcn.00405770.c; disasm 0x405770
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = char* line (sub_405850's local buffer).
    // Splits the line on spaces; the token that follows a "LOCAL" token (both longer than 4 chars) is copied
    // to this+0x368. Returns 1 if the last >4-char token was "LOCAL", else 0.
    /** Splits a line on spaces, copies the token after "LOCAL" to the local address; 1 if LOCAL was last. */
    parseLocalAddressLine(line: any): any {
      let var_58: any = 0;                       // 0x40577f..0x405781: [ebp-0x58] = 0
      let ebx: any = 0;                          // 0x405784: mov ebx, ecx (= 0)
      const var_54 = new Int8Array(0x50);   // local char buffer [ebp-0x54]..[ebp-0x5]
      let var_4: any = 0;                        // [ebp-4]
      let var_5c: any;                           // [ebp-0x5c]
      const esi = sub_469274(line);          // 0x405786..0x40578f: strlen(edi); esi = eax
      if (esi > 0) {                        // 0x405791..0x405795: cmp esi, 0; jg 0x4057a7 (signed)
        var_4 = this.field_0x368;         // 0x4057a7..0x4057b0: [ebp-4] = this+0x368
        do {
          if (line[ebx] === 0x20) {          // 0x4057b3..0x4057b7: cmp byte [edi+ebx], 0x20; jne 0x4057c4
            let edx: any = (ebx + 0) | 0;        // 0x4057b9..0x4057bb: edx = ebx + edi
            do {
              edx = (edx + 1) | 0;          // 0x4057bd: inc edx
              ebx = (ebx + 1) | 0;          // 0x4057be: inc ebx
            } while (line[edx] === 0x20);    // 0x4057bf..0x4057c2: cmp byte [edx], 0x20; je 0x4057bd
          }
          var_5c = 0;                       // 0x4057c4: mov dword [ebp-0x5c], 0
          // 0x4057cb..0x4057d3: cmp ebx, esi; jge 0x4057d5 (signed); cmp byte [edi+ebx], 0x20; jne 0x405825
          if (ebx < esi && line[ebx] !== 0x20) {
            let edx: any = 0;                    // 0x405825: edx = &[ebp-0x54] (index into var_54)
            let ecx: any = (ebx + 0) | 0;        // 0x405828..0x40582a: ecx = ebx + edi
            for (;;) {
              var_54[edx] = line[ecx];       // 0x40582c..0x40582e: al = [ecx]; mov [edx], al
              edx = (edx + 1) | 0;          // 0x405830: inc edx
              ecx = (ecx + 1) | 0;          // 0x405831: inc ecx
              ebx = (ebx + 1) | 0;          // 0x405832: inc ebx
              if (ebx >= esi) break;        // 0x405833..0x405835: cmp ebx, esi; jge 0x405843 (signed)
              if (line[ecx] === 0x20) break; // 0x405837..0x40583a: cmp byte [ecx], 0x20; je 0x405843
              if (!ult(edx, 0x4f)) break;   // 0x40583c..0x405841: cmp edx, &[ebp-0x5]; jb 0x40582c (unsigned)
            }
            var_5c = edx;                   // 0x405843..0x40584a: [ebp-0x5c] = edx - &[ebp-0x54]
          }
          // 0x4057d5..0x4057d8: ecx = [ebp-0x5c]; mov byte [ebp+ecx-0x54], 0
          var_54[var_5c] = 0;
          if (var_5c > 4) {                 // 0x4057dd..0x4057e0: cmp ecx, 4; jle 0x40581c (signed)
            // 0x4057e2..0x4057eb: push 0x4765c4 ("LOCAL"); push &[ebp-0x54]; call sub_4691c0 (strcmp)
            if (sub_4691c0(var_54, 0x4765c4) === 0) {   // 0x4057f3..0x4057f5: test eax, eax; jne 0x405800
              var_58 = 1;                   // 0x4057f7: mov dword [ebp-0x58], 1
            } else {
              if (var_58 !== 0) {           // 0x405800..0x405804: cmp dword [ebp-0x58], 0; je 0x405815
                sub_469210(var_4, var_54);  // 0x405806..0x40580d: strcpy([ebp-4], &[ebp-0x54])
              }
              var_58 = 0;                   // 0x405815: mov dword [ebp-0x58], 0
            }
          }
        } while (ebx < esi);                // 0x40581c..0x40581e: cmp ebx, esi; jl 0x4057b3 (signed)
      }
      // 0x405797..0x40579d: cmp dword [ebp-0x58], 1; sbb eax, eax; inc eax  → (var_58 <u 1) ? 0 : 1
      return ult(var_58, 1) ? 0 : 1;
    }

    // Port of sub_405850 — PseudoC-result/sub_405850.c; ghidra fcn.00405850.c; disasm 0x405850
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = path (char*). The only caller (sub_419f10 @0x419f70)
    // passes ro_u32(0x4779ac) = 0x47799c "Capone.config", an image string → byte read via ro_u8.
    // Loads the config text file line by line; on a missing file / early EOF it rewrites it via sub_405d95.
    // Returns 1 (null/empty path), 0 (loaded), or sub_405d95's result.
    /** Reads Capone.config line by line with clamping; rewrites it on a missing or truncated file. */
    loadConfigFile(path: any): any {
      // 0x405861..0x405868: test edi, edi; je 0x40586a; cmp byte [edi], 0; jne 0x405878
      if (!path || ro_u8(path) === 0) {
        return 1;                           // 0x40586a: mov eax, 1
      }
      // local char buf[0x100] at [ebp-0x100]. UNVERIFIED: initial stack contents unknown (taken as 0);
      // fgets always fills it before any read.
      const buf = new Int8Array(0x100);
      let eax: any;
      // 0x405878..0x40587e: push 0x4765ca ("r"); push edi; call sub_46af58 (fopen)
      const esi = sub_46af58(path, 0x4765ca);
      if (!esi) {                           // 0x405888..0x40588a: test esi, esi; je 0x405d47
        return this.saveConfigFile(path);        // 0x405d47..0x405d4a: push edi; ecx = ebx; call sub_405d95 (eax kept)
      }

      // ---- line 1: name (field_0x0) ----
      // 0x405890..0x40589d: push esi; push 0xff; push buf; call sub_46b2c8 (fgets)
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x4058a5..0x4058a7: test eax, eax; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b..0x405d7c: fclose(esi)
        return this.saveConfigFile(path);        // 0x405d84..0x405d87
      }
      if (ugt(sub_469274(buf), 1)) {        // 0x4058ad..0x4058bf: strlen(buf); cmp eax, 1; jbe 0x4058e6 (unsigned)
        eax = sub_469274(buf);              // 0x4058c1..0x4058c8: strlen(buf) (its push stays on the stack)
        buf[eax - 1] = 0;                   // 0x4058cd: mov byte [ebp+eax-0x101], 0
        this.setPlayerName(buf);               // 0x4058d5..0x4058de: push buf; ecx = ebx; call sub_405fc7 (ret 4)
      }

      // ---- line 2: field_0x14 (1..4) ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x4058e6..0x4058fd: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 1)) {        // 0x405903..0x405915: strlen(buf); cmp eax, 1; jbe 0x405953
        eax = sub_469274(buf);              // 0x405917..0x40591e
        buf[eax - 1] = 0;                   // 0x405923: mov byte [ebp+eax-0x101], 0
        eax = sub_46b340(buf);              // 0x40592b..0x405932: push buf; call sub_46b340 (atol)
        this.field_0x14 = eax | 0;           // 0x405937: mov [ebx+0x14], eax
        if (eax < 1) {                      // 0x40593d..0x405944: ecx = 1; cmp eax, ecx; jge 0x405949 (signed)
          this.field_0x14 = 1;               // 0x405946: mov [ebx+0x14], ecx
        }
        if (this.field_0x14 > 4) {           // 0x405949..0x40594e: cl = 4; cmp [ebx+0x14], ecx; jle 0x405953 (signed)
          this.field_0x14 = 4;               // 0x405950: mov [ebx+0x14], ecx
        }
      }

      // ---- line 3: field_0x18 (0..0xc8) ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405953..0x40596a: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 1)) {        // 0x405970..0x405982: strlen(buf); cmp eax, 1; jbe 0x4059bd
        eax = sub_469274(buf);              // 0x405984..0x40598b
        buf[eax - 1] = 0;                   // 0x405990: mov byte [ebp+eax-0x101], 0
        eax = sub_46b340(buf);              // 0x405998..0x40599f: atol(buf)
        this.field_0x18 = eax | 0;           // 0x4059a4: mov [ebx+0x18], eax
        if (eax < 0) {                      // 0x4059aa..0x4059ae: ecx = 0; cmp eax, ecx; jns 0x4059b3
          this.field_0x18 = 0;               // 0x4059b0: mov [ebx+0x18], ecx
        }
        if (this.field_0x18 > 0xc8) {        // 0x4059b3..0x4059b8: cl = -0x38 (ecx = 0xc8); cmp [ebx+0x18], ecx; jle (signed)
          this.field_0x18 = 0xc8;            // 0x4059ba: mov [ebx+0x18], ecx
        }
      }

      // ---- line 4: address list (" LOCAL <addr>") → sub_405770 ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x4059bd..0x4059d4: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 0xa)) {      // 0x4059da..0x4059ec: strlen(buf); cmp eax, 0xa; jbe 0x405a1b (unsigned)
        eax = sub_469274(buf);              // 0x4059ee..0x4059f5 (add esp, 4 @0x405a02 pops it)
        buf[eax - 1] = 0;                   // 0x4059fa: mov byte [ebp+eax-0x101], 0
        // 0x405a05..0x405a0e: push buf; ecx = ebx; call sub_405770 (ret 4)
        if (this.parseLocalAddressLine(buf) !== 0) {   // 0x405a13..0x405a15: test eax, eax; jne 0x405d7b
          sub_46ae64(esi);                  // 0x405d7b
          return this.saveConfigFile(path);      // 0x405d87
        }
      }

      // ---- line 5: field_0x340 (server name) ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405a1b..0x405a32: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 2)) {        // 0x405a38..0x405a4a: strlen(buf); cmp eax, 2; jbe 0x405a71 (unsigned)
        eax = sub_469274(buf);              // 0x405a4c..0x405a53 (its push is popped by add esp, 4 @0x405a6e)
        buf[eax - 1] = 0;                   // 0x405a58: mov byte [ebp+eax-0x101], 0
        this.setLocationName(buf);               // 0x405a60..0x405a69: push buf; ecx = ebx; call sub_405f12 (ret 4)
      }

      // ---- line 6: field_0x34c (0..0xf) ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405a71..0x405a88: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 1)) {        // 0x405a8e..0x405aa0: strlen(buf); cmp eax, 1; jbe 0x405ae7
        eax = sub_469274(buf);              // 0x405aa2..0x405aa9
        buf[eax - 1] = 0;                   // 0x405aae: mov byte [ebp+eax-0x101], 0
        eax = sub_46b340(buf);              // 0x405ab6..0x405abd: atol(buf)
        this.field_0x34c = eax | 0;          // 0x405ac2: mov [ebx+0x34c], eax
        if (eax < 0) {                      // 0x405acb..0x405acf: cmp eax, 0; jns 0x405ad7
          this.field_0x34c = 0;              // 0x405ad1: mov [ebx+0x34c], ecx (= 0)
        }
        if (this.field_0x34c > 0xf) {        // 0x405ad7..0x405adf: cl = 0xf; cmp [ebx+0x34c], ecx; jle (signed)
          this.field_0x34c = 0xf;            // 0x405ae1: mov [ebx+0x34c], ecx
        }
      }

      // ---- line 7: field_0x350 (0..0xf) ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405ae7..0x405afe: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 1)) {        // 0x405b04..0x405b16: strlen(buf); cmp eax, 1; jbe 0x405b5d
        eax = sub_469274(buf);              // 0x405b18..0x405b1f
        buf[eax - 1] = 0;                   // 0x405b24: mov byte [ebp+eax-0x101], 0
        eax = sub_46b340(buf);              // 0x405b2c..0x405b33: atol(buf)
        this.field_0x350 = eax | 0;          // 0x405b38: mov [ebx+0x350], eax
        if (eax < 0) {                      // 0x405b41..0x405b45: cmp eax, 0; jns 0x405b4d
          this.field_0x350 = 0;              // 0x405b47: mov [ebx+0x350], ecx (= 0)
        }
        if (this.field_0x350 > 0xf) {        // 0x405b4d..0x405b55: cl = 0xf; cmp [ebx+0x350], ecx; jle (signed)
          this.field_0x350 = 0xf;            // 0x405b57: mov [ebx+0x350], ecx
        }
      }

      // ---- line 8: field_0x354[0..4] ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405b5d..0x405b74: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (ugt(sub_469274(buf), 8)) {        // 0x405b7a..0x405b8c: strlen(buf); cmp eax, 8; jbe 0x405bd9 (unsigned)
        // 0x405b8e..0x405b95: push buf; call sub_469274 — this push (= &buf) is NOT popped before the sscanf
        // below, so it becomes sscanf's 8th argument, i.e. the pointer for the 6th "%ld" (CApp.md §4.1).
        eax = sub_469274(buf);
        buf[eax - 1] = 0;                   // 0x405b9a: mov byte [ebp+eax-0x101], 0
        // 0x405ba2..0x405bd1: push &+0x364; &+0x360; &+0x35c; &+0x358; &+0x354; push 0x4765cc
        // ("%ld %ld %ld %ld %ld %ld"); push buf; call sub_46a404 (sscanf); add esp, 0x20 (7 args + leftover slot)
        sub_46a404(buf, 0x4765cc,
          ref(this.field_0x354, 0), ref(this.field_0x354, 1), ref(this.field_0x354, 2),
          ref(this.field_0x354, 3), ref(this.field_0x354, 4),
          bufDwordRef(buf));                // leftover push @0x405b94 (&buf): a 6th number is stored into buf[0..3]
      }

      // ---- line 9: field_0x3b8 (0..0x14) ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405bd9..0x405bf0: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (sub_469274(buf) !== 0) {          // 0x405bf6..0x405c07: strlen(buf); test eax, eax; je 0x405c3d
        eax = sub_46b340(buf);              // 0x405c09..0x405c10: atol(buf) (no newline strip on this line)
        this.field_0x3b8 = eax | 0;          // 0x405c15: mov [ebx+0x3b8], eax
        if (eax < 0) {                      // 0x405c1e..0x405c22: cmp eax, 0; jns 0x405c2a
          this.field_0x3b8 = 0;              // 0x405c24: mov [ebx+0x3b8], ecx (= 0)
        }
        if (this.field_0x3b8 >= 0x15) {      // 0x405c2a..0x405c31: cmp dword [ebx+0x3b8], 0x15; jl 0x405c3d (signed)
          this.field_0x3b8 = 0x14;           // 0x405c33: mov dword [ebx+0x3b8], 0x14
        }
      }

      // ---- line 10: field_0x412[0..3] ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405c3d..0x405c54: fgets; je 0x405d58
        this.field_0x412[3] = 0x64;          // 0x405d58: mov word [ebx+0x418], 0x64
        sub_46ae64(esi);                    // 0x405d61..0x405d62: fclose(esi)
        return this.saveConfigFile(path);        // 0x405d6a..0x405d6d
      }
      if (sub_469274(buf) !== 0) {          // 0x405c5a..0x405c6b: strlen(buf); test eax, eax; je 0x405cb9
        eax = sub_469274(buf);              // 0x405c6d..0x405c74 (popped by add esp, 4 @0x405c81)
        buf[eax - 1] = 0;                   // 0x405c79: mov byte [ebp+eax-0x101], 0
        // 0x405c84..0x405cac: push &+0x418; &+0x416; &+0x414; &+0x412; push 0x4765e4 ("%d %d %d %d");
        // push buf; call sub_46a404 (sscanf). Each %d stores 32 bits through an int16 slot (CApp.md §4.1):
        // the high half overwrites the next word; for +0x418 that is field_0x41a[0].
        eax = sub_46a404(buf, 0x4765e4,
          spill16Ref(this.field_0x412, 0, this.field_0x412, 1),
          spill16Ref(this.field_0x412, 1, this.field_0x412, 2),
          spill16Ref(this.field_0x412, 2, this.field_0x412, 3),
          spill16Ref(this.field_0x412, 3, this.field_0x41a, 0));
        if (eax !== 4) {                    // 0x405cb4..0x405cb7: cmp eax, 4; je 0x405cc2
          this.field_0x412[3] = 0x64;        // 0x405cb9: mov word [ebx+0x418], 0x64
        }
      } else {
        this.field_0x412[3] = 0x64;          // 0x405cb9: mov word [ebx+0x418], 0x64 (je from 0x405c6b)
      }

      // ---- line 11: field_0x3bc ----
      if (!sub_46b2c8(buf, 0xff, esi)) {    // 0x405cc2..0x405cd9: fgets; je 0x405d7b
        sub_46ae64(esi);                    // 0x405d7b
        return this.saveConfigFile(path);        // 0x405d87
      }
      if (sub_469274(buf) !== 0) {          // 0x405cdf..0x405cf0: strlen(buf); test eax, eax; je 0x405d33
        eax = sub_469274(buf);              // 0x405cf2..0x405cf9 (popped by add esp, 4 @0x405d06)
        buf[eax - 1] = 0;                   // 0x405cfe: mov byte [ebp+eax-0x101], 0
        // 0x405d09..0x405d1c: push &+0x3bc; push 0x4765f0 ("%d"); push buf; call sub_46a404 (sscanf)
        eax = sub_46a404(buf, 0x4765f0, ref(this, 'field_0x3bc'));
        if (eax !== 1) {                    // 0x405d24..0x405d27: cmp eax, 1; je 0x405d33
          this.field_0x3bc = 0;              // 0x405d29: mov dword [ebx+0x3bc], 0
        }
      }
      sub_46ae64(esi);                      // 0x405d33..0x405d34: push esi; call sub_46ae64 (fclose)
      return 0;                             // 0x405d3c: xor eax, eax
    }

    // Port of sub_405d95 — PseudoC-result/sub_405d95.c; ghidra fcn.00405d95.c; disasm 0x405d95
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = path (char*). All callers (sub_405850, sub_406030,
    // sub_424c51 @0x425184, sub_433705 @0x433872) pass ro_u32(0x4779ac) or sub_405850's own path → image string.
    // Writes the config file. Returns 1 (null/empty path), 2 (fopen failed), 0 (written).
    /** Writes all config fields to the text file; returns 0 ok, 1 bad path, 2 fopen failure. */
    saveConfigFile(path: any): any {
      // 0x405d9c..0x405da8: cmp dword [ebp+8], 0; je 0x405daa; eax = [ebp+8]; cmp byte [eax], 0; jne 0x405db5
      if (!path || ro_u8(path) === 0) {
        return 1;                           // 0x405daa: mov eax, 1
      }
      // 0x405db5..0x405dbd: push 0x4765f3 ("w"); push [ebp+8]; call sub_46af58 (fopen)
      const esi = sub_46af58(path, 0x4765f3);
      if (!esi) {                           // 0x405dc5..0x405dc9: test esi, esi; jne 0x405dd6
        return 2;                           // 0x405dcb: mov eax, 2
      }
      sub_46950c(esi, 0x4765fa, this.field_0x0);       // 0x405dd6..0x405ddd: fprintf(esi, "%s\n", this)
      sub_46950c(esi, 0x4765f5, this.field_0x14);      // 0x405de2..0x405deb: fprintf(esi, "%ld\n", [ebx+0x14])
      sub_46950c(esi, 0x4765f5, this.field_0x18);      // 0x405df0..0x405df9: fprintf(esi, "%ld\n", [ebx+0x18])
      if (this.field_0x368[0] !== 0) {       // 0x405e01..0x405e08: cmp byte [ebx+0x368], 0; je 0x405e21
        sub_46950c(esi, 0x4765fe, this.field_0x368);   // 0x405e0a..0x405e17: fprintf(esi, " LOCAL %s\n", this+0x368)
      } else {
        sub_46950c(esi, 0x476609);          // 0x405e21..0x405e27: fprintf(esi, "\n")
      }
      sub_46950c(esi, 0x4765fa, this.field_0x340);     // 0x405e2f..0x405e3c: fprintf(esi, "%s\n", this+0x340)
      sub_46950c(esi, 0x4765f5, this.field_0x34c);     // 0x405e41..0x405e4d: fprintf(esi, "%ld\n", [ebx+0x34c])
      sub_46950c(esi, 0x4765f5, this.field_0x350);     // 0x405e52..0x405e5e: fprintf(esi, "%ld\n", [ebx+0x350])
      // 0x405e63..0x405e87: push [+0x364],[+0x360],[+0x35c],[+0x358],[+0x354]; push 0x47661c
      // ("%ld %ld %ld %ld %ld\n"); push esi; call sub_46950c
      sub_46950c(esi, 0x47661c, this.field_0x354[0], this.field_0x354[1], this.field_0x354[2],
        this.field_0x354[3], this.field_0x354[4]);
      sub_46950c(esi, 0x4765f5, this.field_0x3b8);     // 0x405e8c..0x405e98: fprintf(esi, "%ld\n", [ebx+0x3b8])
      // 0x405e9d..0x405ec3: movsx [+0x418],[+0x416],[+0x414],[+0x412] (sign-extended words);
      // push 0x47660f ("%d %d %d %d\n"); push esi; call sub_46950c
      sub_46950c(esi, 0x47660f, i16(this.field_0x412[0]), i16(this.field_0x412[1]),
        i16(this.field_0x412[2]), i16(this.field_0x412[3]));
      sub_46950c(esi, 0x47660b, this.field_0x3bc);     // 0x405ec8..0x405ed4: fprintf(esi, "%d\n", [ebx+0x3bc])
      sub_46ae64(esi);                      // 0x405ed9..0x405eda: fclose(esi)
      return 0;                             // 0x405ee2: xor eax, eax
    }

    // Port of sub_405f12 — PseudoC-result/sub_405f12.c; ghidra fcn.00405f12.c; disasm 0x405f12
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = char* (byte array). Setter of field_0x340 char[0xc].
    /** Copies a non-empty location string (default "Earth") into the 9-char field. */
    setLocationName(name: any): any {
      // 0x405f1c..0x405f23: test ebx, ebx; je 0x405f43; cmp byte [ebx], 0; je 0x405f43
      if (!name || name[0] === 0) {
        return;                             // eax not set: original returns caller's stale eax
      }
      // 0x405f25..0x405f31: push ebx; call sub_469274 (strlen); cmp eax, 9; ja 0x405f49 (unsigned)
      if (ugt(sub_469274(name), 9)) {
        // 0x405f49..0x405f53: push 9; push ebx; push esi+0x340; call sub_469170 (strncpy)
        const eax = sub_469170(this.field_0x340, name, 9);
        this.field_0x340[9] = 0;             // 0x405f58: mov byte [esi+0x349], 0
        return eax;                         // eax = strncpy result (dst)
      }
      // 0x405f33..0x405f3b: push ebx; push esi+0x340; call sub_469210 (strcpy)
      return sub_469210(this.field_0x340, name);   // eax = strcpy result (dst)
    }

    // Port of sub_405fc7 — PseudoC-result/sub_405fc7.c; ghidra fcn.00405fc7.c; disasm 0x405fc7
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = char* (byte array). Setter of field_0x0 char[0x14]
    // (the name buffer is at offset 0, so the original's dst pointer `this` is field_0x0).
    /** Copies a non-empty player name into the 19-char name buffer. */
    setPlayerName(name: any): any {
      // 0x405fd1..0x405fd8: test ebx, ebx; je 0x405ff2; cmp byte [ebx], 0; je 0x405ff2
      if (!name || name[0] === 0) {
        return;                             // eax not set: original returns caller's stale eax
      }
      // 0x405fda..0x405fe6: push ebx; call sub_469274 (strlen); cmp eax, 0x13; ja 0x405ff8 (unsigned)
      if (ugt(sub_469274(name), 0x13)) {
        // 0x405ff8..0x405ffc: push 0x13; push ebx; push esi; call sub_469170 (strncpy)
        const eax = sub_469170(this.field_0x0, name, 0x13);
        this.field_0x0[0x13] = 0;            // 0x406001: mov byte [esi+0x13], 0
        return eax;                         // eax = strncpy result (dst)
      }
      // 0x405fe8..0x405fea: push ebx; push esi; call sub_469210 (strcpy)
      return sub_469210(this.field_0x0, name);     // eax = strcpy result (dst)
    }

    // Port of sub_406010 — PseudoC-result/sub_406010.c; ghidra fcn.00406010.c; disasm 0x406010
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of field_0x3b8, accepted if < 0x15 (signed; no lower bound).
    /** Stores the current episode index if it is below 0x15; returns the argument. */
    setCurrentEpisode(episode: any): any {
      if (episode < 0x15) {                     // 0x40601a..0x40601d: cmp eax, 0x15; jge 0x406028 (signed)
        this.field_0x3b8 = episode | 0;         // 0x40601f..0x406022: ecx = this; mov [ecx+0x3b8], eax
      }
      return episode;                           // eax = [ebp+8] on both paths
    }

    // Port of sub_414b60 — PseudoC-result/sub_414b60.c; ghidra fcn.00414b60.c; disasm 0x414b60
    // __thiscall (ecx = this), plain ret. Getter of field_0x18.
    /** Returns the game view border inset (0..200) set by the preferences slider. */
    getViewInset(): any {
      return this.field_0x18;               // 0x414b67..0x414b6a: eax = this; mov eax, [eax+0x18]
    }

    // Port of sub_414e20 — PseudoC-result/sub_414e20.c; ghidra fcn.00414e20.c; disasm 0x414e20
    // __thiscall (ecx = this), plain ret. Returns `this`, used by every caller as char* (the name at offset 0,
    // e.g. 0x40f3f5 push eax → sub_442ec6), so the JS value is the char[0x14] array field_0x0.
    /** Returns the player name char buffer. */
    getPlayerName(): any {
      return this.field_0x0;                // 0x414e27: mov eax, [ebp-4] (= this = &this->field_0x0)
    }

    // Port of sub_414eb0 — PseudoC-result/sub_414eb0.c; ghidra fcn.00414eb0.c; disasm 0x414eb0
    // __thiscall (ecx = this), plain ret. Getter of field_0x3b8.
    /** Returns the current episode index (0..20). */
    getCurrentEpisode(): any {
      return this.field_0x3b8;              // 0x414eb7..0x414eba: mov eax, [eax+0x3b8]
    }

    // Port of sub_41eeb0 — PseudoC-result/sub_41eeb0.c; ghidra fcn.0041eeb0.c; disasm 0x41eeb0
    // __thiscall (ecx = this), plain ret. Returns &this->field_0x340 (char[0xc]).
    /** Returns the location name char buffer (default "Earth"). */
    getLocationName(): any {
      return this.field_0x340;              // 0x41eeb7..0x41eeba: eax = this; add eax, 0x340
    }

    // Port of sub_41ef50 — PseudoC-result/sub_41ef50.c; ghidra fcn.0041ef50.c; disasm 0x41ef50
    // __thiscall (ecx = this), plain ret. Getter of field_0x350.
    /** Returns the saved music volume level (0..15). */
    getMusicVolume(): any {
      return this.field_0x350;              // 0x41ef57..0x41ef5a: mov eax, [eax+0x350]
    }

    // Port of sub_41ef70 — PseudoC-result/sub_41ef70.c; ghidra fcn.0041ef70.c; disasm 0x41ef70
    // __thiscall (ecx = this), plain ret. Getter of field_0x34c.
    /** Returns the saved sound-effects volume level (0..15). */
    getSoundVolume(): any {
      return this.field_0x34c;              // 0x41ef77..0x41ef7a: mov eax, [eax+0x34c]
    }

    // Port of sub_43dd90 — PseudoC-result/sub_43dd90.c; ghidra fcn.0043dd90.c; disasm 0x43dd90
    // __thiscall (ecx = this), plain ret. Getter of field_0x3bc.
    /** Returns the highest unlocked episode index. */
    getHighestEpisode(): any {
      return this.field_0x3bc;              // 0x43dd97..0x43dd9a: mov eax, [eax+0x3bc]
    }

    // Port of sub_43ddb0 — PseudoC-result/sub_43ddb0.c; ghidra fcn.0043ddb0.c; disasm 0x43ddb0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of field_0x3bc (no range check).
    /** Stores the highest unlocked episode index (no range check); returns it. */
    setHighestEpisode(episode: any): any {
      this.field_0x3bc = episode | 0;           // 0x43ddba..0x43ddbd: ecx = this; mov [ecx+0x3bc], eax
      return episode;                           // eax = [ebp+8]
    }

    // Port of sub_405ef0 — PseudoC-result/sub_405ef0.c; ghidra fcn.00405ef0.c; disasm 0x405ef0
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of field_0x34c, accepted range 0..0xf.
    /** Sets the sound volume (+0x34c) if it is within 0..15. */
    setSoundVolume(volume: any): any {
      // 0x405efa..0x405f01: test edx, edx; js 0x405f0c; cmp edx, 0x10; jge 0x405f0c (signed)
      if (volume < 0 || volume >= 0x10) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.field_0x34c = volume | 0;           // 0x405f03..0x405f06: eax = this; mov [eax+0x34c], edx
      return this;                          // eax = this (0x405f03)
    }

    // Port of sub_405f64 — PseudoC-result/sub_405f64.c; ghidra fcn.00405f64.c; disasm 0x405f64
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of field_0x18, accepted range 0..0xc8.
    /** Sets the view inset value (+0x18) if it is within 0..200. */
    setViewInset(inset: any): any {
      // 0x405f6e..0x405f78: test edx, edx; js 0x405f80; cmp edx, 0xc8; jg 0x405f80 (signed)
      if (inset < 0 || inset > 0xc8) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.field_0x18 = inset | 0;            // 0x405f7a..0x405f7d: eax = this; mov [eax+0x18], edx
      return this;                          // eax = this (0x405f7a)
    }

    // Port of sub_405f86 — PseudoC-result/sub_405f86.c; ghidra fcn.00405f86.c; disasm 0x405f86
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of field_0x350, accepted range 0..0xf.
    /** Sets the music volume (+0x350) if it is within 0..15. */
    setMusicVolume(volume: any): any {
      // 0x405f90..0x405f97: test edx, edx; js 0x405fa2; cmp edx, 0x10; jge 0x405fa2 (signed)
      if (volume < 0 || volume >= 0x10) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.field_0x350 = volume | 0;           // 0x405f99..0x405f9c: eax = this; mov [eax+0x350], edx
      return this;                          // eax = this (0x405f99)
    }

    // Port of sub_405fa8 — PseudoC-result/sub_405fa8.c; ghidra fcn.00405fa8.c; disasm 0x405fa8
    // __thiscall (ecx = this), 1 stack slot (ret 4). Setter of field_0x14, accepted range 1..4.
    /** Sets the saved new-game slider option (+0x14) if it is within 1..4. */
    setNewGameOption(value: any): any {
      // 0x405fb2..0x405fb9: test edx, edx; jle 0x405fc1; cmp edx, 5; jge 0x405fc1 (signed)
      if (value <= 0 || value >= 5) {
        return;                             // eax not set: original returns caller's stale eax
      }
      this.field_0x14 = value | 0;            // 0x405fbb..0x405fbe: eax = this; mov [eax+0x14], edx
      return this;                          // eax = this (0x405fbb)
    }

    // Port of sub_41efb0 — PseudoC-result/sub_41efb0.c; ghidra fcn.0041efb0.c; disasm 0x41efb0
    // __thiscall (ecx = this), plain ret. ax-only return: mov ax, word [this+0x410] (upper eax bits = upper
    // bits of `this`; no extension in the callee).
    /** Returns the 16-bit server port word at +0x410 (default 0x31d9). */
    getServerPort(): any {
      return this.field_0x410;              // 0x41efb7..0x41efba: eax = this; mov ax, word [eax+0x410]
    }

    // Port of sub_41efd0 — PseudoC-result/sub_41efd0.c; ghidra fcn.0041efd0.c; disasm 0x41efd0
    // __thiscall (ecx = this), plain ret. Returns &this->field_0x3c0 (char[0x50]).
    /** Returns the configured host address string buffer at +0x3c0. */
    getHostAddress(): any {
      return this.field_0x3c0;              // 0x41efd7..0x41efda: eax = this; add eax, 0x3c0
    }

    // Port of sub_41f010 — PseudoC-result/sub_41f010.c; ghidra fcn.0041f010.c; disasm 0x41f010
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = index. Returns dword [this+0x354+4*i] (i > 5 → i = 0).
    /** Returns comm tuning value index (0..5, >5 -> 0) from the int array at +0x354. */
    getCommSetting(index: any): any {
      let edx: any = index;                       // 0x41f017: mov edx, [ebp+8]
      if (!(edx <= 5)) {                    // 0x41f01a..0x41f01d: cmp edx, 5; jle 0x41f021 (signed)
        edx = 0;                            // 0x41f01f: xor edx, edx
      }
      // 0x41f021..0x41f024: eax = this; mov eax, dword [eax+4*edx+0x354]
      if (edx === 5) {
        // CApp.md §4.1 overlap: i = 5 reads bytes +0x368..+0x36b (field_0x368[0..3]) as a little-endian dword (§12b).
        return rd32(this.field_0x368, 0);
      }
      // UNVERIFIED: a negative index reads before field_0x354 (fields +0x350, +0x34c, ...); ported literally as
      // arr[idx]. All known callers (0x41ce0e..0x41cfdb) pass constants 0..4.
      return this.field_0x354[edx];
    }

    // Port of sub_4268d0 — PseudoC-result/sub_4268d0.c; ghidra fcn.004268d0.c; disasm 0x4268d0
    // __thiscall (ecx = this), plain ret. Getter of field_0x14.
    /** Returns the saved new-game slider option at +0x14 (1..4). */
    getNewGameOption(): any {
      return this.field_0x14;               // 0x4268d7..0x4268da: mov eax, [eax+0x14]
    }

    // Port of sub_436c50 — PseudoC-result/sub_436c50.c; ghidra fcn.00436c50.c; disasm 0x436c50
    // __thiscall (ecx = this), plain ret. Returns &this->field_0x368 (char[0x50]).
    /** Returns the LOCAL address string buffer at +0x368. */
    getLocalAddress(): any {
      return this.field_0x368;              // 0x436c57..0x436c5a: eax = this; add eax, 0x368
    }

    // Port of sub_442170 — PseudoC-result/sub_442170.c; ghidra fcn.00442170.c; disasm 0x442170
    // __thiscall (ecx = this), 1 stack slot (ret 4): arg2 = index. ax-only return: mov ax, word [this+2*i+0x412]
    // (upper eax bits = upper bits of the index; the callers @0x43f53d..0x43f576 use only ax via sub_472c6e).
    /** Returns the 16-bit usage counter at +0x412 for the given index (no bound check). */
    getUsageCounter(index: any): any {
      // UNVERIFIED: no bound check in the original; i >= 4 would read field_0x41a / beyond, i < 0 before the
      // array. Ported literally as arr[idx]. All known callers pass constants 0..3.
      return this.field_0x412[index];        // 0x442177..0x44217d: eax = i; ecx = this; mov ax, word [ecx+2*eax+0x412]
    }

    // Port of sub_442190 — PseudoC-result/sub_442190.c; ghidra fcn.00442190.c; disasm 0x442190
    // Getter of field_0x33c (count of initialised server-address rows, CApp.md §4). __thiscall (ecx = this),
    // no stack slots (plain ret 0x4421a3). _abi.json: params [ecx], returns eax.
    /** Returns the number of initialised server address rows (+0x33c). */
    getServerAddressCount(): any {
      // 0x442194..0x442197: mov [ebp-4], ecx; mov eax, [ebp-4]
      // 0x44219a: mov eax, dword ptr [eax+0x33c]  (32-bit load, no extension)
      return this.field_0x33c;               // 0x4421a0..0x4421a3: mov esp, ebp; pop ebp; ret
    }

    // Port of sub_4421b0 — PseudoC-result/sub_4421b0.c; ghidra fcn.004421b0.c; disasm 0x4421b0
    // Returns &this->field_0x1c[s0] (char[0x50] row; no bound check). __thiscall (ecx = this), one stack slot
    // (ret 0x4 @0x4421c6). _abi.json: params [ecx, s0], returns eax.
    /** Returns the server address string row at the given index of the +0x1c table. */
    getServerAddress(index: any): any {
      // 0x4421b4: mov [ebp-4], ecx
      // 0x4421b7..0x4421c0: eax = [ebp+8]; imul eax, eax, 0x50; add eax, [ebp-4]; add eax, 0x1c
      // UNVERIFIED: the original performs no bound check; s0 outside 0..9 yields an address outside field_0x1c
      // (past +0x33b or before +0x1c), which cannot be represented here; per §12b an unrepresentable pointer throws
      // instead of yielding undefined. Row count 10 = _layouts.json CAppConfig 0x1c "count": 10.
      if (index < 0 || index >= 10) throw new Error('sub_4421b0: row index ' + index + ' outside field_0x1c (UNVERIFIED)');
      return this.field_0x1c[index];           // 0x4421c3..0x4421c6: mov esp, ebp; pop ebp; ret 0x4
    }
}

function spill16Ref(loArr: any, loIdx: any, hiArr: any, hiIdx: any) {
  return {
    get: () => ((loArr[loIdx] & 0xffff) | (hiArr[hiIdx] << 16)) | 0,
    set: (v: any) => { loArr[loIdx] = v; hiArr[hiIdx] = v >> 16; },
  };
}

// Helper (not an original function): a pointer to the first dword of a local char buffer (little-endian,
// via mem.js rd32/wr32 per §12b). Used for the leftover strlen stack slot that sscanf @0x405bd1 receives as
// its 6th "%ld" pointer.
function bufDwordRef(buf: any) {
  return {
    get: () => rd32(buf, 0),
    set: (v: any) => { wr32(buf, 0, v); },
  };
}

