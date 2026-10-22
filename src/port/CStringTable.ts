// CStringTable.js — localized string table; static instance at 0x4a0cc0 (G.data_4a0cc0, BSS, 0x12c bytes).
// Layout: docs/specs/structs/_layouts.json "CStringTable" (groupTables (+0x0) = ptr[0x25] group bases,
// groupCounts (+0x94) = int32[0x25] group entry counts, language (+0x128) = int32 language column);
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


    // Original: sub_466db0 at 0x466db0
    // ABI: ecx = this; s0 = lang ([ebp+8]); ret 0x4; returns this (0x466ff5: mov eax, esi).
    /** Constructor: sets the language column and the 37 string group tables and counts. */
    initStringTable(language: any): any {
      this.language = language | 0;
      this.groupTables[0] = 0x49201c;
      this.groupCounts[0] = 0x8;
      this.groupTables[1] = 0x493950;
      this.groupCounts[1] = 0x3f;
      this.groupTables[2] = 0x493c68;
      this.groupCounts[2] = 0x1;
      this.groupTables[3] = 0x493d1c;
      this.groupCounts[3] = 0x6;
      this.groupTables[4] = 0x493dc8;
      this.groupCounts[4] = 0x2;
      this.groupTables[5] = 0x494ee0;
      this.groupCounts[5] = 0x58;
      this.groupTables[6] = 0x495320;
      this.groupCounts[6] = 0x1;
      this.groupTables[7] = 0x495358;
      this.groupCounts[7] = 0x3;
      this.groupTables[8] = 0x4958e4;
      this.groupCounts[8] = 0x18;
      this.groupTables[9] = 0x497454;
      this.groupCounts[9] = 0x48;
      this.groupTables[10] = 0x4978bc;
      this.groupCounts[10] = 0x1;
      this.groupTables[11] = 0x497964;
      this.groupCounts[11] = 0x2;
      this.groupTables[12] = 0x497be0;
      this.groupCounts[12] = 0xa;
      this.groupTables[13] = 0x497c7c;
      this.groupCounts[13] = 0x1;
      this.groupTables[14] = 0x498200;
      this.groupCounts[14] = 0x12;
      this.groupTables[15] = 0x4982f0;
      this.groupCounts[15] = 0x1;
      this.groupTables[16] = 0x499e14;
      this.groupCounts[16] = 0x4f;
      this.groupTables[17] = 0x49bda4;
      this.groupCounts[17] = 0x32;
      this.groupTables[18] = 0x49c014;
      this.groupCounts[18] = 0x1;
      this.groupTables[19] = 0x49c4f8;
      this.groupCounts[19] = 0xb;
      this.groupTables[20] = 0x49d234;
      this.groupCounts[20] = 0x1e;
      this.groupTables[21] = 0x49d3b8;
      this.groupCounts[21] = 0x1;
      this.groupTables[22] = 0x49d3e8;
      this.groupCounts[22] = 0x1;
      this.groupTables[23] = 0x49d40c;
      this.groupCounts[23] = 0x1;
      this.groupTables[24] = 0x49d440;
      this.groupCounts[24] = 0x1;
      this.groupTables[25] = 0x49d878;
      this.groupCounts[25] = 0xa;
      this.groupTables[26] = 0x49d908;
      this.groupCounts[26] = 0x1;
      this.groupTables[27] = 0x49d938;
      this.groupCounts[27] = 0x2;
      this.groupTables[28] = 0x49da18;
      this.groupCounts[28] = 0x2;
      this.groupTables[29] = 0x49de6c;
      this.groupCounts[29] = 0x17;
      this.groupTables[30] = 0x49e958;
      this.groupCounts[30] = 0x18;
      this.groupTables[31] = 0x49eac4;
      this.groupCounts[31] = 0x1;
      this.groupTables[32] = 0x49eae8;
      this.groupCounts[32] = 0x1;
      this.groupTables[33] = 0x49eb24;
      this.groupCounts[33] = 0x1;
      this.groupTables[34] = 0x49eb48;
      this.groupCounts[34] = 0x1;
      this.groupTables[35] = 0x49eb70;
      this.groupCounts[35] = 0x1;
      this.groupTables[36] = 0x49ebcc;
      this.groupCounts[36] = 0x1;
      return this;
    }

    // Original: sub_467000 at 0x467000
    // ABI: ecx = this; s0 = group ([ebp+8]); s1 = idx ([ebp+0xc]); ret 0x8.
    // Returns a char* image VA: the entry, or 0x49ebd8 ("** Error: No text defined! **").
    /** Returns the localized string for group/index, or the 'No text defined' error string. */
    getString(group: any, index: any): any {
      if (group >= 0x25) {
        return 0x49ebd8;
      }
      // UNVERIFIED: a negative group passes the signed check above; the original then reads before the
      // struct ([ebx+4*esi+0x94]). Ported literally as an out-of-range array index.
      const count = this.groupCounts[group];
      if (count <= index) {
        return 0x49ebd8;
      }
      let offset: any = Math.imul(index, 0xc);
      const lang = this.language;
      offset = (offset + (lang << 2)) | 0;
      const table = this.groupTables[group];
      return ro_u32((offset + table) >>> 0); // read-only group table in the image
    }
}

