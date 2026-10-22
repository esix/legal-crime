// CStringTable.js — localized string table; static instance at 0x4a0cc0 (G.data_4a0cc0, BSS, 0x12c bytes).
// Layout: docs/specs/structs/_layouts.json "CStringTable" (field_0x0 = ptr[0x25] group bases,
// field_0x94 = int32[0x25] group entry counts, field_0x128 = int32 language column);
// spec UIObjectsSmall.md §18. The group tables themselves (0x49201c.., 0xc bytes/entry = 3 char*)
// are never written (_globals.json: mutable=false) and are read from the image with ro_u32.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
// </imports>

// CStringTable has no vtable; its member functions are methods of this class (create one with new CStringTable()).
export class CStringTable {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_466db0 — PseudoC-result/sub_466db0.c; ghidra fcn.00466db0.c; disasm 0x466db0
    // ABI: ecx = this; s0 = lang ([ebp+8]); ret 0x4; returns this (0x466ff5: mov eax, esi).
    /** Constructor: sets the language column and the 37 string group tables and counts. */
    initStringTable(language: any): any {
      this.language = language | 0;        // 0x466db9: mov [esi+0x128], eax
      this.groupTables[0] = 0x49201c;    // 0x466dbf: mov [esi+0x0], 0x49201c
      this.groupCounts[0] = 0x8;        // 0x466dc5: mov [esi+0x94], 0x8
      this.groupTables[1] = 0x493950;    // 0x466dcf: mov [esi+0x4], 0x493950
      this.groupCounts[1] = 0x3f;       // 0x466dd6: mov [esi+0x98], 0x3f
      this.groupTables[2] = 0x493c68;    // 0x466de0: mov [esi+0x8], 0x493c68
      // 0x466de7: mov eax, 0x1
      this.groupCounts[2] = 0x1;        // 0x466dec: mov [esi+0x9c], eax
      this.groupTables[3] = 0x493d1c;    // 0x466df2: mov [esi+0xc], 0x493d1c
      this.groupCounts[3] = 0x6;        // 0x466df9: mov [esi+0xa0], 0x6
      this.groupTables[4] = 0x493dc8;    // 0x466e03: mov [esi+0x10], 0x493dc8
      // 0x466e0a: mov ecx, 0x2
      this.groupCounts[4] = 0x2;        // 0x466e0f: mov [esi+0xa4], ecx
      this.groupTables[5] = 0x494ee0;    // 0x466e15: mov [esi+0x14], 0x494ee0
      this.groupCounts[5] = 0x58;       // 0x466e1c: mov [esi+0xa8], 0x58
      this.groupTables[6] = 0x495320;    // 0x466e26: mov [esi+0x18], 0x495320
      this.groupCounts[6] = 0x1;        // 0x466e2d: mov [esi+0xac], eax
      this.groupTables[7] = 0x495358;    // 0x466e33: mov [esi+0x1c], 0x495358
      this.groupCounts[7] = 0x3;        // 0x466e3a: mov [esi+0xb0], 0x3
      this.groupTables[8] = 0x4958e4;    // 0x466e44: mov [esi+0x20], 0x4958e4
      this.groupCounts[8] = 0x18;       // 0x466e4b: mov [esi+0xb4], 0x18
      this.groupTables[9] = 0x497454;    // 0x466e55: mov [esi+0x24], 0x497454
      this.groupCounts[9] = 0x48;       // 0x466e5c: mov [esi+0xb8], 0x48
      this.groupTables[10] = 0x4978bc;   // 0x466e66: mov [esi+0x28], 0x4978bc
      this.groupCounts[10] = 0x1;       // 0x466e6d: mov [esi+0xbc], eax
      this.groupTables[11] = 0x497964;   // 0x466e73: mov [esi+0x2c], 0x497964
      this.groupCounts[11] = 0x2;       // 0x466e7a: mov [esi+0xc0], ecx
      this.groupTables[12] = 0x497be0;   // 0x466e80: mov [esi+0x30], 0x497be0
      // 0x466e87: mov edx, 0xa
      this.groupCounts[12] = 0xa;       // 0x466e8c: mov [esi+0xc4], edx
      this.groupTables[13] = 0x497c7c;   // 0x466e92: mov [esi+0x34], 0x497c7c
      this.groupCounts[13] = 0x1;       // 0x466e99: mov [esi+0xc8], eax
      this.groupTables[14] = 0x498200;   // 0x466e9f: mov [esi+0x38], 0x498200
      this.groupCounts[14] = 0x12;      // 0x466ea6: mov [esi+0xcc], 0x12
      this.groupTables[15] = 0x4982f0;   // 0x466eb0: mov [esi+0x3c], 0x4982f0
      this.groupCounts[15] = 0x1;       // 0x466eb7: mov [esi+0xd0], eax
      this.groupTables[16] = 0x499e14;   // 0x466ebd: mov [esi+0x40], 0x499e14
      this.groupCounts[16] = 0x4f;      // 0x466ec4: mov [esi+0xd4], 0x4f
      this.groupTables[17] = 0x49bda4;   // 0x466ece: mov [esi+0x44], 0x49bda4
      this.groupCounts[17] = 0x32;      // 0x466ed5: mov [esi+0xd8], 0x32
      this.groupTables[18] = 0x49c014;   // 0x466edf: mov [esi+0x48], 0x49c014
      this.groupCounts[18] = 0x1;       // 0x466ee6: mov [esi+0xdc], eax
      this.groupTables[19] = 0x49c4f8;   // 0x466eec: mov [esi+0x4c], 0x49c4f8
      this.groupCounts[19] = 0xb;       // 0x466ef3: mov [esi+0xe0], 0xb
      this.groupTables[20] = 0x49d234;   // 0x466efd: mov [esi+0x50], 0x49d234
      this.groupCounts[20] = 0x1e;      // 0x466f04: mov [esi+0xe4], 0x1e
      this.groupTables[21] = 0x49d3b8;   // 0x466f0e: mov [esi+0x54], 0x49d3b8
      this.groupCounts[21] = 0x1;       // 0x466f15: mov [esi+0xe8], eax
      this.groupTables[22] = 0x49d3e8;   // 0x466f1b: mov [esi+0x58], 0x49d3e8
      this.groupCounts[22] = 0x1;       // 0x466f22: mov [esi+0xec], eax
      this.groupTables[23] = 0x49d40c;   // 0x466f28: mov [esi+0x5c], 0x49d40c
      this.groupCounts[23] = 0x1;       // 0x466f2f: mov [esi+0xf0], eax
      this.groupTables[24] = 0x49d440;   // 0x466f35: mov [esi+0x60], 0x49d440
      this.groupCounts[24] = 0x1;       // 0x466f3c: mov [esi+0xf4], eax
      this.groupTables[25] = 0x49d878;   // 0x466f42: mov [esi+0x64], 0x49d878
      this.groupCounts[25] = 0xa;       // 0x466f49: mov [esi+0xf8], edx
      this.groupTables[26] = 0x49d908;   // 0x466f4f: mov [esi+0x68], 0x49d908
      this.groupCounts[26] = 0x1;       // 0x466f56: mov [esi+0xfc], eax
      this.groupTables[27] = 0x49d938;   // 0x466f5c: mov [esi+0x6c], 0x49d938
      this.groupCounts[27] = 0x2;       // 0x466f63: mov [esi+0x100], ecx
      this.groupTables[28] = 0x49da18;   // 0x466f69: mov [esi+0x70], 0x49da18
      this.groupCounts[28] = 0x2;       // 0x466f70: mov [esi+0x104], ecx
      this.groupTables[29] = 0x49de6c;   // 0x466f76: mov [esi+0x74], 0x49de6c
      this.groupCounts[29] = 0x17;      // 0x466f7d: mov [esi+0x108], 0x17
      this.groupTables[30] = 0x49e958;   // 0x466f87: mov [esi+0x78], 0x49e958
      this.groupCounts[30] = 0x18;      // 0x466f8e: mov [esi+0x10c], 0x18
      this.groupTables[31] = 0x49eac4;   // 0x466f98: mov [esi+0x7c], 0x49eac4
      this.groupCounts[31] = 0x1;       // 0x466f9f: mov [esi+0x110], eax
      this.groupTables[32] = 0x49eae8;   // 0x466fa5: mov [esi+0x80], 0x49eae8
      this.groupCounts[32] = 0x1;       // 0x466faf: mov [esi+0x114], eax
      this.groupTables[33] = 0x49eb24;   // 0x466fb5: mov [esi+0x84], 0x49eb24
      this.groupCounts[33] = 0x1;       // 0x466fbf: mov [esi+0x118], eax
      this.groupTables[34] = 0x49eb48;   // 0x466fc5: mov [esi+0x88], 0x49eb48
      this.groupCounts[34] = 0x1;       // 0x466fcf: mov [esi+0x11c], eax
      this.groupTables[35] = 0x49eb70;   // 0x466fd5: mov [esi+0x8c], 0x49eb70
      this.groupCounts[35] = 0x1;       // 0x466fdf: mov [esi+0x120], eax
      this.groupTables[36] = 0x49ebcc;   // 0x466fe5: mov [esi+0x90], 0x49ebcc
      this.groupCounts[36] = 0x1;       // 0x466fef: mov [esi+0x124], eax
      return this;                       // 0x466ff5: mov eax, esi; 0x466ff9: ret 0x4
    }

    // Port of sub_467000 — PseudoC-result/sub_467000.c; ghidra fcn.00467000.c; disasm 0x467000
    // ABI: ecx = this; s0 = group ([ebp+8]); s1 = idx ([ebp+0xc]); ret 0x8.
    // Returns a char* image VA (§4): the entry, or 0x49ebd8 ("** Error: No text defined! **").
    /** Returns the localized string for group/index, or the 'No text defined' error string. */
    getString(group: any, index: any): any {
      if (group >= 0x25) {                // 0x46700a: cmp esi, 0x25; jge 0x467037 (signed)
        return 0x49ebd8;                // 0x467037: mov eax, 0x49ebd8
      }
      // 0x46700f: lea ecx, [ebx+4*esi]
      // UNVERIFIED: a negative group passes the signed check above; the original then reads before the
      // struct ([ebx+4*esi+0x94]). Ported literally as an out-of-range array index (§7b).
      const edx = this.groupCounts[group];  // 0x467012: mov edx, [ecx+0x94]
      if (edx <= index) {                // 0x467018: cmp edx, [ebp+0xc]; jle 0x467037 (signed)
        return 0x49ebd8;                // 0x467037: mov eax, 0x49ebd8
      }
      let edx_1: any = Math.imul(index, 0xc); // 0x46701d..0x467020: mov edx, [ebp+0xc]; imul edx, edx, 0xc
      const eax = this.language;      // 0x467023: mov eax, [ebx+0x128]
      edx_1 = (edx_1 + (eax << 2)) | 0; // 0x467029: lea edx, [edx+4*eax]
      const ecx = this.groupTables[group];   // 0x46702c: mov ecx, [ecx]
      return ro_u32((edx_1 + ecx) >>> 0); // 0x46702e: mov eax, [edx+ecx] (read-only group table in the image)
    }
}

