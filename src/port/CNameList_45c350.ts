// CNameList_45c350.js — player-name pool embedded at CStartNetScreen+0xc8 (0x14 bytes).
// Layout: docs/specs/structs/_layouts.json "CNameList_45c350" (CList at +0x0, int32 at +0x10);
// spec UIObjectsBig.md:565, :597 (CList held as names (+0x0)).
// The CList sits at offset 0, so every `ecx = this` handed to a CList routine is arg1.names (+0x0).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { crtOperatorNew } from "./crt.js";
import { nameItemMatchesRecord } from "./free_457d79.js";
// </imports>

// CNameList_45c350 has no vtable; its member functions are methods of this class (create one with new CNameList_45c350()).
export class CNameList_45c350 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_45c350 at 0x45c350
    // ABI: ecx = this; plain `ret`; returns this.
    /** Constructs the list and loads the 8 default player-name strings into the global table. */
    initNameList(): any {
      this.names.initList();                         // 0x45c356..0x45c358: CList ctor (ecx = this+0)
      const zero = 0;                                     // 0x45c35d: xor eax, eax
      this.selectedIndex = zero;                              // 0x45c35f: mov [ebx+0x10], eax
      // 0x45c362..0x45c3f3: data_4e3a08[i] = sub_467000(0x4a0cc0, 0, i), i = 0..7 (string group 0)
      G.data_4e3a08[0] = G.data_4a0cc0.getString(0, 0);   // 0x45c362..0x45c36e
      G.data_4e3a08[1] = G.data_4a0cc0.getString(0, 1);   // 0x45c373..0x45c381 (data_4e3a0c)
      G.data_4e3a08[2] = G.data_4a0cc0.getString(0, 2);   // 0x45c386..0x45c394 (data_4e3a10)
      G.data_4e3a08[3] = G.data_4a0cc0.getString(0, 3);   // 0x45c399..0x45c3a7 (data_4e3a14)
      G.data_4e3a08[4] = G.data_4a0cc0.getString(0, 4);   // 0x45c3ac..0x45c3ba (data_4e3a18)
      G.data_4e3a08[5] = G.data_4a0cc0.getString(0, 5);   // 0x45c3bf..0x45c3cd (data_4e3a1c)
      G.data_4e3a08[6] = G.data_4a0cc0.getString(0, 6);   // 0x45c3d2..0x45c3e0 (data_4e3a20)
      G.data_4e3a08[7] = G.data_4a0cc0.getString(0, 7);   // 0x45c3e5..0x45c3f3 (data_4e3a24)
      return this;                                        // 0x45c3f8: mov eax, ebx
    }

    // Original: sub_45c400 at 0x45c400
    // ABI: ecx = this; plain `ret`. Destroys every item, then the list.
    /** Destructor: deletes every item in the list, then destroys the list. */
    destroyNameList(): any {
      let nameItem: any = this.names.navigate(4);            // 0x45c407..0x45c410: push 4; call 0x41f3c2
      if (nameItem !== 0) {                                   // 0x45c412: test ebx,ebx; je 0x45c438
        do {
          this.names.removeCurrent();                     // 0x45c416..0x45c418: call 0x41f670
          if (nameItem !== 0) {                               // 0x45c41d: test ebx,ebx; je 0x45c429
            nameItem.destroy(1);                     // 0x45c421..0x45c427: push 1; call [[ebx]]
          }
          nameItem = this.names.navigate(4);            // 0x45c429..0x45c432: push 4; call 0x41f3c2
        } while (nameItem !== 0);                             // 0x45c434: test ebx,ebx; jne 0x45c416
      }
      return this.names.destroyList();                  // 0x45c438..0x45c43a: call 0x41f2c7 (eax = its result)
    }

    // Original: sub_45c472 at 0x45c472
    // ABI: ecx = this; plain `ret`. Returns the name of entry #(+0x10), or a round-robin default name.
    /** Returns the selected entry name, or a round-robin default name if none. */
    getCurrentName(): any {
      let index: any = 0;                                       // 0x45c47a: xor ebx, ebx
      let nameItem: any = this.names.navigate(4);            // 0x45c47c..0x45c485: push 4; call 0x41f3c2
      if (nameItem !== 0 && this.selectedIndex > index) {           // 0x45c487: test edi; je 0x45c490; 0x45c48b: cmp [esi+0x10],ebx; jg 0x45c4a0
        for (;;) {
          index = (index + 1) | 0;                           // 0x45c4a0: inc ebx
          nameItem = this.names.navigate(5);            // 0x45c4a1..0x45c4aa: push 5; call 0x41f3c2
          if (nameItem === 0) break;                          // 0x45c4ac: test edi,edi; je 0x45c490
          if (!(this.selectedIndex > index)) break;            // 0x45c4b0..0x45c4b5: cmp ecx,ebx; jg 0x45c4a0; jmp 0x45c490
        }
      }
      // 0x45c490
      if (nameItem !== 0) {                                   // 0x45c490: test edi,edi; je 0x45c4b9
        return nameItem.getName();                          // 0x45c494..0x45c496: call 0x45c5c0 (ecx = edi)
      }
      index = G.data_48e230;                               // 0x45c4b9: mov ebx, [0x48e230]
      G.data_48e230 = (G.data_48e230 + 1) | 0;           // 0x45c4bf: inc dword [0x48e230]
      // 0x45c4c5..0x45c4d2: mov ecx,8; mov eax,[0x48e230]; cdq; idiv ecx; mov [0x48e230], edx
      G.data_48e230 = (G.data_48e230 % 8) | 0;
      return G.data_4e3a08[index];                         // 0x45c4d8: mov eax, [4*ebx + 0x4e3a08]
    }

    // Original: sub_45c4e4 at 0x45c4e4
    // ABI: ecx = this, s0 = item (vtable object; deleted via slot 0 if not inserted); ret 0x4.
    /** Appends a new ref item for the item unless a duplicate exists, else deletes it. */
    addItemIfAbsent(item: any): any {
      let record: any = item;                                    // 0x45c4ec: mov esi, [ebp+0x8]
      let value: any = this.names.navigate(4);            // 0x45c4ef..0x45c4f3: push 4; call 0x41f3c2
      let nameItem: any = value;                                     // 0x45c4f8: mov ebx, eax
      let state: any = nameItem !== 0 ? 0x45c536 : 0x45c4fe;       // 0x45c4fa: test ebx,ebx; jne 0x45c536
      for (;;) {
        if (state === 0x45c536) {
          value = nameItemMatchesRecord(nameItem, record);                    // 0x45c536..0x45c539: push esi; ecx = ebx; call 0x45c2f8
          if (value === 0) {                               // 0x45c53e: test eax,eax; jne 0x45c559
            value = this.names.navigate(5);          // 0x45c542..0x45c546: push 5; call 0x41f3c2
            nameItem = value;                                   // 0x45c54b: mov ebx, eax
          } else {
            record = 0;                                     // 0x45c559: xor esi, esi
            nameItem = 0;                                     // 0x45c55b: xor ebx, ebx
          }
          // 0x45c55d: test ebx,ebx; jne 0x45c536; jmp 0x45c4fe
          state = nameItem !== 0 ? 0x45c536 : 0x45c4fe;
          continue;
        }
        // 0x45c4fe
        if (record === 0) {                                 // 0x45c4fe: test esi,esi; je 0x45c52f
          return value;                                    // 0x45c52f..0x45c533: ret 0x4 (eax = last callee result)
        }
        value = crtOperatorNew(0x108);                         // 0x45c502..0x45c507: operator new(0x108)
        nameItem = value;                                       // 0x45c50f: mov ebx, eax
        if (nameItem !== 0) {                                 // 0x45c511: test ebx,ebx; je 0x45c51f
          zeroInit(nameItem, 'CRefItem_48e234');              // new memory is zero-filled
          value = nameItem.initRefItem48e234(record);                    // 0x45c515..0x45c518: push esi; ecx = ebx; call 0x45c2c0
          nameItem = value;                                     // 0x45c51d: mov ebx, eax
        }
        if (nameItem !== 0) {                                 // 0x45c51f: test ebx,ebx; jne 0x45c54f
          // 0x45c54f..0x45c552: push ebx; ecx = edi; call 0x45c443; jmp 0x45c52f
          // sub_45c443 hands its ecx to the CList routine sub_41f3e0, so ecx is the CList at this+0.
          value = this.names.appendOrDeleteItem(nameItem);
          return value;                                    // 0x45c52f..0x45c533
        }
        if (record !== 0) {                                 // 0x45c523: test esi,esi; je 0x45c52f
          value = record.destroy(1);                 // 0x45c527..0x45c52d: push 1; ecx = esi; call [[esi]]
        }
        return value;                                      // 0x45c52f..0x45c533: ret 0x4
      }
    }

    // Original: sub_45c563 at 0x45c563
    // ABI: ecx = this; plain `ret`. Advances the selected index (+0x10), wrapping past the item count.
    /** Increments the selected index, wrapping to 0 when past the item count. */
    advanceSelection(): any {
      // 0x45c56a: lea eax,[ebx+0x10]; 0x45c56d: inc dword [eax]
      this.selectedIndex = (this.selectedIndex + 1) | 0;
      // 0x45c56f..0x45c574: ecx = ebx; call 0x45c5e0 (count via sub_414d80 -> CList +0xc)
      const itemCount = this.names.countItems();
      if (itemCount < this.selectedIndex) {                        // 0x45c57c: cmp eax,[ecx]; jge 0x45c586
        this.selectedIndex = 0;                              // 0x45c580: mov dword [ecx], 0
      }
      return itemCount;                                        // 0x45c58a: ret (eax = count)
    }
}

