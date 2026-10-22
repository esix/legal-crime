// free_4670a5.js — free functions (no owning class per _owners_final.json), batch B_4670a5.
// Strict port of: sub_4670a5, sub_468006, sub_468120, sub_468210, sub_468370.
//
// Representations used in this file (_conventions.md §4, §12b):
//  - sub_4670a5 (episode-file loader) keeps its whole 0x48c-byte stack frame [ebp-0x48c .. ebp-1] as ONE raw
//    byte area `frame` (index = 0x48c - k for [ebp-k], see FR below). Its fscanf targets are word locals that sit
//    2 bytes apart while "%d"/"%ld"/"%f" store a full dword, so each store overwrites the following word, and the
//    original then pushes `dword [ebp-k]` of such a pair (= two packed words). A raw byte view with rd16s/rd32/wr32
//    reproduces those overlaps exactly (same technique as CControl_Id01.js sub_403560 / CApp_part5.js sub_41d700).
//    The two pointer locals of that frame ([ebp-0x48c] FILE*, [ebp-0x18] object*) are JS variables instead; no
//    fscanf target overlaps them (except the unbounded "%[^\n]" overflow noted at its site).
//  - String locals (`lea eax,[ebp-k]` passed as char*) are `frame.subarray(FR - k)` (aliases, §12b).
//  - A float stack slot is passed as the float32 value (JS number); the callees do `fld dword [ebp+N]`.
// Helpers (not original functions): stackDwordRef / stackFloatRef — fscanf out-params that write a dword /
// float32 into the raw frame (§4 ref semantics on a raw byte area).
// [ebp-k] ↔ frame[FR - k] for sub_4670a5 (sub esp, 0x48c @0x4670a8)
// <imports>
import { ro_i32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { lo16s, rd16s, rd32, setLo16, wr16, wr32 } from "../runtime/mem.js";
import { fromInt32, toFloat32 } from "../runtime/x87.js";
import { sub_403d46, sub_404390, sub_42a150, sub_42edf0, sub_43a990, sub_43b1d8, sub_43b297, sub_43bc06, sub_43c198, sub_4635e7, sub_463750, sub_4638a6, sub_463980, sub_463a13, sub_463ae0, sub_463b93, sub_463ca0, sub_463f81, sub_464025, sub_4640f0 } from "./classes.ts";
import { sub_404b90, sub_4691c0, sub_46956c, sub_46a378, sub_46a3a4, sub_46ae64, sub_46af58, sub_46cf88 } from "./crt.js";
import { sub_437280 } from "./free_433b20.js";
import { sub_43c2e3 } from "./free_4399f3.js";
import { sub_467050 } from "./free_464460.js";
// </imports>

const FR = 0x48c;

function stackDwordRef(frame, off) {
    return {
        get: () => rd32(frame, off),
        set: (v) => { wr32(frame, off, v | 0); },
    };
}

function stackFloatRef(frame, off) {
    const dv = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
    return {
        get: () => dv.getFloat32(off, true),
        set: (v) => { dv.setFloat32(off, v, true); },   // fscanf %f stores a float32 (fstp dword, 0x46d566)
    };
}

// Port of sub_4670a5 — PseudoC-result/sub_4670a5.c; ghidra fcn.004670a5.c; disasm 0x4670a5
// cdecl (plain ret): s0 = world (CWorld*, kept in esi), s1 = episode file name (char*).
// Parses the ".epi" episode file: EPI_VER10, FUNDS, MAP, RANDOM, PLAYER*, VCOND*, UNIT*, ALLIANCE*, BRIBEADVANCE*.
// Returns 1 on success, 0 on any error (after logging it through sub_437280).
export function sub_4670a5(s0, s1) {
    // UNVERIFIED: the original frame bytes are uninitialised stack garbage; zero-filled here. They matter only where a
    // word is pushed that no fscanf assigned in this call (fscanf assigning fewer fields in VCOND cases 1..4, which
    // do not check the count, and the FUNDS [ebp-0x288] / RANDOM [ebp-0x284] reads, whose count is not checked either;
    // only the low word of [ebp-0x284] is preset to 0 at 0x4670b4).
    const frame = new Uint8Array(FR);
    const esi = s0;                                                  // 0x4670b1: mov esi, [ebp+8]
    let ebx = 0;
    let edi = 0;
    let eax = 0;
    let var_18 = 0;                                                  // [ebp-0x18]: last unit created (object*)
    wr16(frame, FR - 0x284, 0);                                      // 0x4670b4: mov word [ebp-0x284], 0
    // 0x4670bd..0x4670ca: push 0x49ec30 ("r"); push [ebp+0xc]; call 0x46af58 (fopen); add esp, 8
    eax = sub_46af58(s1, 0x49ec30);
    const var_48c = eax;                                             // 0x4670cf: mov [ebp-0x48c], eax
    if (eax === 0) {                                                 // 0x4670cd: test eax, eax; jne 0x4670ef
        sub_437280(0x49ec32, 0x26);                                  // 0x4670d7..0x4670e3: "Couldn't open episode file.", 0x26
        return 0;                                                    // 0x4670e6: xor eax, eax
    }
    const buf = frame.subarray(FR - 0x488);                          // [ebp-0x488]: token buffer (0x100 bytes)
    // 0x4670ef..0x467106: fscanf(fp, 0x49ec58 " %s \n ", &[ebp-0x488]); add esp, 0xc
    sub_46a3a4(var_48c, 0x49ec58, buf);
    // 0x467109..0x46711f: strcmp(&[ebp-0x488], 0x49ec4e "EPI_VER10"); jne 0x467800
    if (sub_4691c0(buf, 0x49ec4e) !== 0) {
        // 0x467800..0x467817: sub_437280(0x49ecea "Unknown episode file version.", 0x2e); fclose(fp); add esp, 0xc
        sub_437280(0x49ecea, 0x2e);
        sub_46ae64(var_48c);
        return 0;                                                    // 0x46781a: xor eax, eax
    }
    // 0x467125..0x467143: fscanf(fp, 0x49ec65 " %s %ld \n ", &[ebp-0x488], &[ebp-0x288]); add esp, 0x10
    sub_46a3a4(var_48c, 0x49ec65, buf, stackDwordRef(frame, FR - 0x288));
    // 0x467146..0x46715c: strcmp(buf, 0x49ec5f "FUNDS"); jne 0x467823
    if (sub_4691c0(buf, 0x49ec5f) !== 0) {
        sub_437280(0x49ed08, 0x37);                                  // 0x467823..0x46782a: "Funds label missing.", 0x37
        sub_46ae64(var_48c);                                         // 0x46782f..0x467835: fclose(fp)
        return 0;                                                    // 0x46783d
    }
    const map388 = frame.subarray(FR - 0x388);                       // [ebp-0x388]: map name (0x100 bytes)
    // 0x467162..0x467180: fscanf(fp, 0x49ec74 " %s %s \n ", buf, &[ebp-0x388]); add esp, 0x10
    // UNVERIFIED: original can overflow [ebp-0x488]/[ebp-0x388] here (unbounded %s, X8)
    sub_46a3a4(var_48c, 0x49ec74, buf, map388);
    // 0x467183..0x467199: strcmp(buf, 0x49ec70 "MAP"); jne 0x467846
    if (sub_4691c0(buf, 0x49ec70) !== 0) {
        sub_437280(0x49ed1d, 0x40);                                  // 0x467846..0x46784d: "Map label missing.", 0x40
        sub_46ae64(var_48c);                                         // 0x467852..0x467858: fclose(fp)
        return 0;                                                    // 0x467860
    }
    // 0x46719f..0x4671b2: sprintf(buf, 0x49ec7e "Maps\\%s", &[ebp-0x388]) (3 slots left on the stack until 0x4671dc)
    sub_46956c(buf, 0x49ec7e, map388);
    // 0x4671b7..0x4671c1: push 0x7878; call 0x46a378 (operator new); add esp, 4
    ebx = sub_46a378(0x7878);
    zeroInit(ebx, 'CControl_Id01');                                  // decision X2 (ctor sub_403d46 = CControl_Id01)
    if (ebx) {                                                       // 0x4671c6: test ebx, ebx; je 0x4671dc
        // 0x4671ca..0x4671d5: push 0; push dword [ebp-0x288]; push esi; mov ecx, ebx; call 0x403d46
        ebx = sub_403d46(ebx, esi, rd32(frame, FR - 0x288), 0);
    }
    // 0x4671dc: add esp, 0xc (sprintf's slots)
    // 0x4671df..0x4671f7: test ebx, ebx; je 0x467869; push buf; call [vtable+0x70]; test eax, eax; je 0x467869
    if (ebx === 0 || ebx.loadMapFile(buf) === 0) {
        sub_437280(0x49ed30, 0x49);                                  // 0x467869..0x467870: "World creation failed! Episode map!", 0x49
        sub_46ae64(var_48c);                                         // 0x467875..0x46787b: fclose(fp)
        return 0;                                                    // 0x467883
    }
    sub_43b297(esi, ebx);                                            // 0x4671fd..0x467200: push ebx; mov ecx, esi; call 0x43b297
    // 0x467205..0x467223: fscanf(fp, 0x49ec8d " %s %d \n ", buf, &[ebp-0x284]); add esp, 0x10
    sub_46a3a4(var_48c, 0x49ec8d, buf, stackDwordRef(frame, FR - 0x284));
    // 0x467226..0x46723c: strcmp(buf, 0x49ec86 "RANDOM"); jne 0x46788c
    if (sub_4691c0(buf, 0x49ec86) !== 0) {
        sub_437280(0x49ed54, 0x53);                                  // 0x46788c..0x467893: "Random label missing.", 0x53
        sub_46ae64(var_48c);                                         // 0x467898..0x46789e: fclose(fp)
        return 0;                                                    // 0x4678a6
    }
    // 0x467242..0x46724a: push dword [ebp-0x284]; mov ecx, esi; call 0x43c2e3 (ax-only result unused)
    sub_43c2e3(esi, rd32(frame, FR - 0x284));
    // 0x46724f..0x467266: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
    sub_46a3a4(var_48c, 0x49ec97, buf);

    // ---- PLAYER section ----
    // 0x467269..0x46727f: strcmp(buf, 0x49ec08 "PLAYER"); jne 0x4673b1
    // 0x467285..0x467295: feof(fp) (sub_404b90); jne 0x4673b1
    if (sub_4691c0(buf, 0x49ec08) === 0 && sub_404b90(var_48c) === 0) {
        do {
            // 0x46729b..0x4672c7: fscanf(fp, 0x49ec9c " %d %d %d %[^\n] \n", &[ebp-0x280], &[ebp-0x27e], &[ebp-0x27c],
            // &[ebp-0x278]); add esp, 0x18
            // UNVERIFIED: original can overflow [ebp-0x278] (0x100 bytes) here (unbounded %[, X8)
            eax = sub_46a3a4(var_48c, 0x49ec9c, stackDwordRef(frame, FR - 0x280), stackDwordRef(frame, FR - 0x27e),
                stackDwordRef(frame, FR - 0x27c), frame.subarray(FR - 0x278));
            if (eax !== 4) {                                         // 0x4672ca: cmp eax, 4; jne 0x4678af
                sub_437280(0x49ed6a, 0x61);                          // 0x4678af..0x4678b6: "Syntax error in player desc.", 0x61
                sub_46ae64(var_48c);                                 // 0x4678bb..0x4678c1: fclose(fp)
                return 0;                                            // 0x4678c9
            }
            // 0x4672d3: cmp word [ebp-0x27e], 0; jne 0x46731c
            if (rd16s(frame, FR - 0x27e) === 0) {
                edi = sub_46a378(0x80);                              // 0x4672dd..0x4672e2: push 0x80; call operator new
                zeroInit(edi, 'CControl_Id02Ex');                    // decision X2 (ctor sub_404390 = CControl_Id02Ex)
                if (edi) {                                           // 0x4672ec: test edi, edi; je 0x467318
                    // 0x4672f0..0x467311: push dword [ebp-0x280]; push dword [ebp-0x27e]; push movsx word [ebp-0x27c];
                    // push &[ebp-0x278]; push 0; push 1; mov ecx, edi; call 0x404390
                    edi = sub_404390(edi, 1, 0, frame.subarray(FR - 0x278), rd16s(frame, FR - 0x27c),
                        rd32(frame, FR - 0x27e), rd32(frame, FR - 0x280));
                }
                ebx = edi;                                           // 0x467318: mov ebx, edi
            } else {
                edi = sub_46a378(0x80);                              // 0x46731c..0x467321: push 0x80; call operator new
                zeroInit(edi, 'CControl_Id02Ex');                    // decision X2 (ctor sub_404390 = CControl_Id02Ex)
                if (edi) {                                           // 0x46732b: test edi, edi; je 0x467357
                    // 0x46732f..0x467350: same pushes as above but push 1; push 1
                    edi = sub_404390(edi, 1, 1, frame.subarray(FR - 0x278), rd16s(frame, FR - 0x27c),
                        rd32(frame, FR - 0x27e), rd32(frame, FR - 0x280));
                }
                ebx = edi;                                           // 0x467357: mov ebx, edi
            }
            if (ebx === 0) {                                         // 0x467359: test ebx, ebx; je 0x4678d2
                sub_437280(0x49ed87, 0x6d);                          // 0x4678d2..0x4678d9: "Add player failed!", 0x6d (no fclose)
                return 0;                                            // 0x4678e1
            }
            sub_43b297(esi, ebx);                                    // 0x467361..0x467364: push ebx; mov ecx, esi; call 0x43b297
            // 0x467369..0x467380: fscanf(fp, 0x49ecae "%s ", buf); add esp, 0xc
            sub_46a3a4(var_48c, 0x49ecae, buf);
            // 0x467383..0x467399: strcmp(buf, "PLAYER"); jne 0x4673b1
            // 0x46739b..0x4673ab: feof(fp); je 0x46729b
        } while (sub_4691c0(buf, 0x49ec08) === 0 && sub_404b90(var_48c) === 0);
    }

    // ---- VCOND section ----
    // 0x4673b1..0x4673c7: strcmp(buf, 0x49ec0f "VCOND"); jne 0x467512
    // 0x4673cd..0x4673dd: feof(fp); jne 0x467512
    if (sub_4691c0(buf, 0x49ec0f) === 0 && sub_404b90(var_48c) === 0) {
        do {
            // 0x4673e3..0x4673fa: fscanf(fp, 0x49ecb2 " %d ", &[ebp-0x178]); add esp, 0xc
            sub_46a3a4(var_48c, 0x49ecb2, stackDwordRef(frame, FR - 0x178));
            const ax = rd16s(frame, FR - 0x178);                     // 0x4673fd: mov ax, word [ebp-0x178]
            if (ax === 0x1) {                                        // 0x467404: cmp ax, 1; je 0x4678ea
                // 0x4678ea..0x467903: fscanf(fp, 0x49ed9a " %d %ld ", &[ebp-0x176], &[ebp-0x174]) (4 slots left until 0x46793f)
                sub_46a3a4(var_48c, 0x49ed9a, stackDwordRef(frame, FR - 0x176), stackDwordRef(frame, FR - 0x174));
                ebx = sub_46a378(0xc);                               // 0x467908..0x46790a: push 0xc; call operator new
                zeroInit(ebx, 'CNetMsg_49137c');                     // decision X2 (ctor sub_4635e7 = CNetMsg_49137c)
                if (ebx) {                                           // 0x467914: test ebx, ebx; je 0x467937
                    // 0x467918..0x46792a: push dword [ebp-0x174]; push dword [ebp-0x176]; push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x176));
                    // 0x46792d..0x467930: push eax; mov ecx, ebx; call 0x4635e7 (ret 8: eax, dword [ebp-0x174])
                    ebx = sub_4635e7(ebx, eax, rd32(frame, FR - 0x174));
                }
                sub_43c198(esi, ebx);                                // 0x467937..0x46793a: push ebx; mov ecx, esi; call 0x43c198
                // 0x46793f: add esp, 0x10; 0x467942: jmp 0x4674ca
            } else if (ax === 0x2) {                                 // 0x46740e: cmp ax, 2; je 0x467947
                // 0x467947..0x467967: fscanf(fp, 0x49ecb7 " %d %d %d ", &[ebp-0x170], &[ebp-0x16e], &[ebp-0x16c])
                sub_46a3a4(var_48c, 0x49ecb7, stackDwordRef(frame, FR - 0x170), stackDwordRef(frame, FR - 0x16e),
                    stackDwordRef(frame, FR - 0x16c));
                ebx = sub_46a378(0x10);                              // 0x46796c..0x46796e: push 0x10; call operator new
                zeroInit(ebx, 'CNetMsg_4913c4');                     // decision X2 (ctor sub_463a13 = CNetMsg_4913c4)
                if (ebx) {                                           // 0x467978: test ebx, ebx; je 0x4679a3
                    // 0x46797c..0x467996: push movsx word [ebp-0x16c]; push dword [ebp-0x16e]; push dword [ebp-0x170];
                    // push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x170));
                    // 0x467999..0x46799c: push eax; mov ecx, ebx; call 0x463a13 (ret 0xc)
                    ebx = sub_463a13(ebx, eax, rd32(frame, FR - 0x16e), rd16s(frame, FR - 0x16c));
                }
                sub_43c198(esi, ebx);                                // 0x4679a3..0x4679a6
                // 0x4679ab: add esp, 0x14; 0x4679ae: jmp 0x4674ca
            } else if (ax === 0x3) {                                 // 0x467418: cmp ax, 3; je 0x4679b3
                // 0x4679b3..0x4679cc: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x168], &[ebp-0x166])
                sub_46a3a4(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x168), stackDwordRef(frame, FR - 0x166));
                ebx = sub_46a378(0xc);                               // 0x4679d1..0x4679d3: push 0xc; call operator new
                zeroInit(ebx, 'CNetMsg_4913d0');                     // decision X2 (ctor sub_463ae0 = CNetMsg_4913d0)
                if (ebx) {                                           // 0x4679dd: test ebx, ebx; je 0x467a02
                    // 0x4679e1..0x4679f5: push movsx word [ebp-0x166]; push dword [ebp-0x168]; push esi; call 0x467050
                    eax = sub_467050(esi, rd32(frame, FR - 0x168));
                    // 0x4679f8..0x4679fb: push eax; mov ecx, ebx; call 0x463ae0 (ret 8)
                    ebx = sub_463ae0(ebx, eax, rd16s(frame, FR - 0x166));
                }
                sub_43c198(esi, ebx);                                // 0x467a02..0x467a05
                // 0x467a0a: add esp, 0x10; 0x467a0d: jmp 0x4674ca
            } else if (ax === 0x4) {                                 // 0x467422: cmp ax, 4; je 0x467a12
                // 0x467a12..0x467a2b: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x164], &[ebp-0x162])
                sub_46a3a4(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x164), stackDwordRef(frame, FR - 0x162));
                ebx = sub_46a378(0xc);                               // 0x467a30..0x467a32: push 0xc; call operator new
                zeroInit(ebx, 'CNetMsg_491394');                     // decision X2 (ctor sub_463750 = CNetMsg_491394)
                if (ebx) {                                           // 0x467a3c: test ebx, ebx; je 0x467a61
                    // 0x467a40..0x467a54: push movsx word [ebp-0x162]; push dword [ebp-0x164]; push esi; call 0x467050
                    eax = sub_467050(esi, rd32(frame, FR - 0x164));
                    // 0x467a57..0x467a5a: push eax; mov ecx, ebx; call 0x463750 (ret 8)
                    ebx = sub_463750(ebx, eax, rd16s(frame, FR - 0x162));
                }
                sub_43c198(esi, ebx);                                // 0x467a61..0x467a64
                // 0x467a69: add esp, 0x10; 0x467a6c: jmp 0x4674ca
            } else if (ax === 0x5) {                                 // 0x46742c: cmp ax, 5; je 0x467a71
                // 0x467a71..0x467a96: fscanf(fp, 0x49eda3 " %d %f %d ", &[ebp-0x15c], &[ebp-0x160], &[ebp-0x15a]); add esp, 0x14
                eax = sub_46a3a4(var_48c, 0x49eda3, stackDwordRef(frame, FR - 0x15c), stackFloatRef(frame, FR - 0x160),
                    stackDwordRef(frame, FR - 0x15a));
                if (eax !== 3) {                                     // 0x467a99: cmp eax, 3; jne 0x467e1e
                    sub_437280(0x49ee3c, 0x99);                      // 0x467e1e..0x467e28: "Syntax error in vcond 5", 0x99
                    sub_46ae64(var_48c);                             // 0x467e2d..0x467e33: fclose(fp)
                    return 0;                                        // 0x467e3b
                }
                ebx = sub_46a378(0x10);                              // 0x467aa2..0x467aa4: push 0x10; call operator new
                zeroInit(ebx, 'CNetMsg_4913b8');                     // decision X2 (ctor sub_463980 = CNetMsg_4913b8)
                if (ebx) {                                           // 0x467aae: test ebx, ebx; je 0x467ad9
                    // 0x467ab2..0x467acc: push movsx word [ebp-0x15a]; push dword [ebp-0x160] (float32 bits);
                    // push dword [ebp-0x15c]; push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x15c));
                    // 0x467acf..0x467ad2: push eax; mov ecx, ebx; call 0x463980 (ret 0xc; callee fld dword [ebp+0xc])
                    ebx = sub_463980(ebx, eax, stackFloatRef(frame, FR - 0x160).get(), rd16s(frame, FR - 0x15a));
                }
                sub_43c198(esi, ebx);                                // 0x467ad9..0x467adc
                // 0x467ae1: jmp 0x4674ca
            } else if (ax === 0x6) {                                 // 0x467436: cmp ax, 6; je 0x467ae6
                // 0x467ae6..0x467b04: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x158], &[ebp-0x156]); add esp, 0x10
                eax = sub_46a3a4(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x158), stackDwordRef(frame, FR - 0x156));
                if (eax !== 2) {                                     // 0x467b07: cmp eax, 2; jne 0x467e44
                    sub_437280(0x49ee54, 0xa5);                      // 0x467e44..0x467e4e: "Syntax error in vcond 6", 0xa5
                    sub_46ae64(var_48c);                             // 0x467e53..0x467e59: fclose(fp)
                    return 0;                                        // 0x467e61
                }
                ebx = sub_46a378(0xc);                               // 0x467b10..0x467b12: push 0xc; call operator new
                zeroInit(ebx, 'CNetMsg_4913ac');                     // decision X2 (ctor sub_4638a6 = CNetMsg_4913ac)
                if (ebx) {                                           // 0x467b1c: test ebx, ebx; je 0x467b41
                    // 0x467b20..0x467b34: push movsx word [ebp-0x156]; push dword [ebp-0x158]; push esi; call 0x467050
                    eax = sub_467050(esi, rd32(frame, FR - 0x158));
                    // 0x467b37..0x467b3a: push eax; mov ecx, ebx; call 0x4638a6 (ret 8)
                    ebx = sub_4638a6(ebx, eax, rd16s(frame, FR - 0x156));
                }
                sub_43c198(esi, ebx);                                // 0x467b41..0x467b44
                // 0x467b49: jmp 0x4674ca
            } else if (ax === 0x7) {                                 // 0x467440: cmp ax, 7; je 0x467b4e
                // 0x467b4e..0x467b81: fscanf(fp, 0x49edae " %d %d %d %d %d ", &[ebp-0x154], &[ebp-0x152], &[ebp-0x150],
                // &[ebp-0x14e], &[ebp-0x14c]); add esp, 0x1c
                eax = sub_46a3a4(var_48c, 0x49edae, stackDwordRef(frame, FR - 0x154), stackDwordRef(frame, FR - 0x152),
                    stackDwordRef(frame, FR - 0x150), stackDwordRef(frame, FR - 0x14e), stackDwordRef(frame, FR - 0x14c));
                if (eax !== 5) {                                     // 0x467b84: cmp eax, 5; jne 0x467e6a
                    sub_437280(0x49ee6c, 0xb0);                      // 0x467e6a..0x467e74: "Syntax error in vcond 7", 0xb0
                    sub_46ae64(var_48c);                             // 0x467e79..0x467e7f: fclose(fp)
                    return 0;                                        // 0x467e87
                }
                wr16(frame, FR - 0x148, rd16s(frame, FR - 0x152));   // 0x467b8d..0x467b94: word [ebp-0x148] = word [ebp-0x152]
                wr16(frame, FR - 0x146, rd16s(frame, FR - 0x150));   // 0x467b9b..0x467ba2: word [ebp-0x146] = word [ebp-0x150]
                ebx = sub_46a378(0x14);                              // 0x467ba9..0x467bab: push 0x14; call operator new
                zeroInit(ebx, 'CNetMsg_4913dc');                     // decision X2 (ctor sub_463b93 = CNetMsg_4913dc)
                if (ebx) {                                           // 0x467bb5: test ebx, ebx; je 0x467bed
                    const s3 = rd16s(frame, FR - 0x14c);             // 0x467bb9..0x467bc0: push movsx word [ebp-0x14c]
                    // 0x467bc1..0x467bca: fild word [ebp-0x14e]; sub esp, 4; fstp dword [esp]
                    const s2 = toFloat32(fromInt32(rd16s(frame, FR - 0x14e)));
                    const s1v = rd32(frame, FR - 0x148);             // 0x467bce: push dword [ebp-0x148]
                    // 0x467bd4..0x467be0: push dword [ebp-0x154]; push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x154));
                    // 0x467be3..0x467be6: push eax; mov ecx, ebx; call 0x463b93 (ret 0x10)
                    ebx = sub_463b93(ebx, eax, s1v, s2, s3);
                }
                sub_43c198(esi, ebx);                                // 0x467bed..0x467bf0
                // 0x467bf5: jmp 0x4674ca
            } else if (ax === 0x8) {                                 // 0x46744a: cmp ax, 8; je 0x467bfa
                // 0x467bfa..0x467c3b: fscanf(fp, 0x49edbf " %d %d %d %d %d %d %d ", &[ebp-0x144], &[ebp-0x142], &[ebp-0x140],
                // &[ebp-0x13e], &[ebp-0x13c], &[ebp-0x13a], &[ebp-0x138]); add esp, 0x24
                eax = sub_46a3a4(var_48c, 0x49edbf, stackDwordRef(frame, FR - 0x144), stackDwordRef(frame, FR - 0x142),
                    stackDwordRef(frame, FR - 0x140), stackDwordRef(frame, FR - 0x13e), stackDwordRef(frame, FR - 0x13c),
                    stackDwordRef(frame, FR - 0x13a), stackDwordRef(frame, FR - 0x138));
                if (eax !== 7) {                                     // 0x467c3e: cmp eax, 7; jne 0x467e90
                    sub_437280(0x49ee84, 0xbf);                      // 0x467e90..0x467e9a: "Syntax error in vcond 8", 0xbf
                    sub_46ae64(var_48c);                             // 0x467e9f..0x467ea5: fclose(fp)
                    return 0;                                        // 0x467ead
                }
                wr16(frame, FR - 0x134, rd16s(frame, FR - 0x142));   // 0x467c47..0x467c4e
                wr16(frame, FR - 0x132, rd16s(frame, FR - 0x140));   // 0x467c55..0x467c5c
                wr16(frame, FR - 0x130, rd16s(frame, FR - 0x13e));   // 0x467c63..0x467c6a
                wr16(frame, FR - 0x12e, rd16s(frame, FR - 0x13c));   // 0x467c71..0x467c78
                ebx = sub_46a378(0x18);                              // 0x467c7f..0x467c81: push 0x18; call operator new
                zeroInit(ebx, 'CNetMsg_4913e8');                     // decision X2 (ctor sub_463ca0 = CNetMsg_4913e8)
                if (ebx) {                                           // 0x467c8b: test ebx, ebx; je 0x467cc2
                    // 0x467c8f..0x467cb5: push dword [ebp-0x138]; push movsx word [ebp-0x13a]; push dword [ebp-0x130];
                    // push dword [ebp-0x134]; push dword [ebp-0x144]; push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x144));
                    // 0x467cb8..0x467cbb: push eax; mov ecx, ebx; call 0x463ca0 (ret 0x14)
                    ebx = sub_463ca0(ebx, eax, rd32(frame, FR - 0x134), rd32(frame, FR - 0x130), rd16s(frame, FR - 0x13a),
                        rd32(frame, FR - 0x138));
                }
                sub_43c198(esi, ebx);                                // 0x467cc2..0x467cc5
                // 0x467cca: jmp 0x4674ca
            } else if (ax === 0x9) {                                 // 0x467454: cmp ax, 9; jne 0x4674ca
                // 0x46745a..0x46747f: fscanf(fp, 0x49ecb7 " %d %d %d ", &[ebp-0x12c], &[ebp-0x12a], &[ebp-0x128]); add esp, 0x14
                eax = sub_46a3a4(var_48c, 0x49ecb7, stackDwordRef(frame, FR - 0x12c), stackDwordRef(frame, FR - 0x12a),
                    stackDwordRef(frame, FR - 0x128));
                if (eax !== 3) {                                     // 0x467482: cmp eax, 3; jne 0x467ccf
                    sub_437280(0x49edd6, 0xcf);                      // 0x467ccf..0x467cd9: "Syntax error in vcond 9", 0xcf
                    sub_46ae64(var_48c);                             // 0x467cde..0x467ce4: fclose(fp)
                    return 0;                                        // 0x467cec
                }
                ebx = sub_46a378(0x10);                              // 0x46748b..0x46748d: push 0x10; call operator new
                zeroInit(ebx, 'CNetMsg_491418');                     // decision X2 (ctor sub_464025 = CNetMsg_491418)
                if (ebx) {                                           // 0x467497: test ebx, ebx; je 0x4674c2
                    // 0x46749b..0x4674b5: push dword [ebp-0x128]; push movsx word [ebp-0x12a]; push dword [ebp-0x12c];
                    // push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x12c));
                    // 0x4674b8..0x4674bb: push eax; mov ecx, ebx; call 0x464025 (ret 0xc)
                    ebx = sub_464025(ebx, eax, rd16s(frame, FR - 0x12a), rd32(frame, FR - 0x128));
                }
                sub_43c198(esi, ebx);                                // 0x4674c2..0x4674c5: push ebx; mov ecx, esi; call 0x43c198
            }
            // 0x4674ca..0x4674e1: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
            sub_46a3a4(var_48c, 0x49ec97, buf);
            // 0x4674e4..0x4674fa: strcmp(buf, "VCOND"); jne 0x467512
            // 0x4674fc..0x46750c: feof(fp); je 0x4673e3
        } while (sub_4691c0(buf, 0x49ec0f) === 0 && sub_404b90(var_48c) === 0);
    }

    // ---- UNIT section ----
    // 0x467512..0x467528: strcmp(buf, 0x49ec15 "UNIT"); jne 0x46768a
    // 0x46752e..0x46753e: feof(fp); jne 0x46768a
    if (sub_4691c0(buf, 0x49ec15) === 0 && sub_404b90(var_48c) === 0) {
        do {
            // 0x467544..0x46757e: fscanf(fp, 0x49ecc2 " %d %d %d %d %d %d", &[ebp-0x124], &[ebp-0x122], &[ebp-0x120],
            // &[ebp-0x11e], &[ebp-0x11c], &[ebp-0x11a]); add esp, 0x20
            eax = sub_46a3a4(var_48c, 0x49ecc2, stackDwordRef(frame, FR - 0x124), stackDwordRef(frame, FR - 0x122),
                stackDwordRef(frame, FR - 0x120), stackDwordRef(frame, FR - 0x11e), stackDwordRef(frame, FR - 0x11c),
                stackDwordRef(frame, FR - 0x11a));
            if (eax !== 6) {                                         // 0x467581: cmp eax, 6; jne 0x467cf5
                sub_437280(0x49edee, 0xe1);                          // 0x467cf5..0x467cff: "Syntax error in unit desc.", 0xe1
                sub_46ae64(var_48c);                                 // 0x467d04..0x467d0a: fclose(fp)
                return 0;                                            // 0x467d12
            }
            if (rd16s(frame, FR - 0x124) === 0x5) {                  // 0x46758a: cmp word [ebp-0x124], 5; je 0x467f02
                edi = sub_46a378(0x10c);                             // 0x467f02..0x467f07: push 0x10c; call operator new
                zeroInit(edi, 'CCadillac');                          // decision X2 (ctor sub_42edf0 = CCadillac)
                if (edi) {                                           // 0x467f11: test edi, edi; je 0x467f43
                    // 0x467f15..0x467f21: push dword [ebp-0x122]; push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x122));
                    // 0x467f24..0x467f33: push eax; push dword [ebp-0x11e]; push dword [ebp-0x120]; mov ecx, esi; call 0x43bc06
                    // (ret 8 pops only [ebp-0x120]/[ebp-0x11e]; the pushed sub_467050 result stays as a slot of the next call)
                    const r467050 = eax;                             // push 0x467f24
                    eax = sub_43bc06(esi, rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                    // 0x467f38..0x467f3c: push eax; push esi; mov ecx, edi; call 0x42edf0 (ret 0xc: esi, eax, slot @0x467f24)
                    edi = sub_42edf0(edi, esi, eax, r467050);
                }
                var_18 = edi;                                        // 0x467f43: mov [ebp-0x18], edi
                if (rd16s(frame, FR - 0x11c) === 0) {                // 0x467f46: cmp word [ebp-0x11c], 0; jne 0x467f5c
                    edi.vt174(0);                       // 0x467f50..0x467f56: push 0; call [vtable+0x174]
                }
                // 0x467f5c..0x467f66: push dword [ebp-0x11a]; mov ecx, edi; call [vtable+0x1ec]
                edi.setAiControlDisabled(rd32(frame, FR - 0x11a));
                sub_43a990(esi, edi);                                // 0x467f6c..0x467f6f: push edi; mov ecx, esi; call 0x43a990
                let var_14 = 0;                                      // 0x467f74: mov word [ebp-0x14], 0 (uint16 counter)
                do {
                    ebx = sub_46a378(0xfc);                          // 0x467f7a..0x467f7f: push 0xfc; call operator new
                    zeroInit(ebx, 'CCharacter');                     // decision X2 (ctor sub_42a150 = CCharacter)
                    if (ebx) {                                       // 0x467f89: test ebx, ebx; je 0x467fbd
                        // 0x467f8d..0x467f99: push dword [ebp-0x122]; push esi; call 0x467050; add esp, 8
                        eax = sub_467050(esi, rd32(frame, FR - 0x122));
                        const r467050 = eax;                         // push 0x467f9c (stays for sub_42a150)
                        // push 2 @0x467f9d (stays for sub_42a150)
                        // 0x467f9f..0x467fad: push dword [ebp-0x11e]; push dword [ebp-0x120]; mov ecx, esi; call 0x43bc06 (ret 8)
                        eax = sub_43bc06(esi, rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                        // 0x467fb2..0x467fb6: push eax; push esi; mov ecx, ebx; call 0x42a150
                        // (ret 0x10: esi, eax, slot @0x467f9d = 2, slot @0x467f9c = sub_467050 result)
                        ebx = sub_42a150(ebx, esi, eax, 2, r467050);
                    }
                    if (rd16s(frame, FR - 0x11c) === 0) {            // 0x467fbd: cmp word [ebp-0x11c], 0; jne 0x467fd3
                        ebx.vt174(0);                   // 0x467fc7..0x467fcd: push 0; call [vtable+0x174]
                    }
                    ebx.setAiControlDisabled(1);                       // 0x467fd3..0x467fd9: push 1; call [vtable+0x1ec]
                    sub_43a990(esi, ebx);                            // 0x467fdf..0x467fe2: push ebx; mov ecx, esi; call 0x43a990
                    edi.boardPassenger(ebx);                     // 0x467fe7..0x467fec: push ebx; mov ecx, edi; call [vtable+0x1fc]
                    var_14 = (var_14 + 1) & 0xffff;                  // 0x467ff2: inc word [ebp-0x14]
                    // 0x467ff6..0x468001: cmp word [ebp-0x14], 4; jae 0x467612 (unsigned); jmp 0x467f7a
                } while (!(var_14 >= 4));
            } else {
                ebx = sub_46a378(0xfc);                              // 0x467598..0x46759d: push 0xfc; call operator new
                zeroInit(ebx, 'CCharacter');                         // decision X2 (ctor sub_42a150 = CCharacter)
                if (ebx) {                                           // 0x4675a7: test ebx, ebx; je 0x4675e1
                    // 0x4675ab..0x4675b7: push dword [ebp-0x122]; push esi; call 0x467050; add esp, 8
                    eax = sub_467050(esi, rd32(frame, FR - 0x122));
                    const r467050 = eax;                             // push 0x4675ba (stays for sub_42a150)
                    const s124 = rd16s(frame, FR - 0x124);           // 0x4675bb..0x4675c2: push movsx word [ebp-0x124] (stays)
                    // 0x4675c3..0x4675d1: push dword [ebp-0x11e]; push dword [ebp-0x120]; mov ecx, esi; call 0x43bc06 (ret 8)
                    eax = sub_43bc06(esi, rd32(frame, FR - 0x120), rd32(frame, FR - 0x11e));
                    // 0x4675d6..0x4675da: push eax; push esi; mov ecx, ebx; call 0x42a150
                    // (ret 0x10: esi, eax, slot @0x4675c2 = movsx word [ebp-0x124], slot @0x4675ba = sub_467050 result)
                    ebx = sub_42a150(ebx, esi, eax, s124, r467050);
                }
                var_18 = ebx;                                        // 0x4675e1: mov [ebp-0x18], ebx
                if (rd16s(frame, FR - 0x11c) === 0) {                // 0x4675e4: cmp word [ebp-0x11c], 0; jne 0x4675fa
                    ebx.setSalary(0);                       // 0x4675ee..0x4675f4: push 0; call [vtable+0x174]
                }
                // 0x4675fa..0x467604: push dword [ebp-0x11a]; mov ecx, ebx; call [vtable+0x1ec]
                ebx.setAiControlDisabled(rd32(frame, FR - 0x11a));
                sub_43a990(esi, ebx);                                // 0x46760a..0x46760d: push ebx; mov ecx, esi; call 0x43a990
            }
            // 0x467612..0x467629: fscanf(fp, 0x49ecd5 "%*[ ]%[^\n] \n", &[ebp-0x118]); add esp, 0xc
            // UNVERIFIED: original can overflow [ebp-0x118] (0x100 bytes) into [ebp-0x18] here (unbounded %[, X8)
            eax = sub_46a3a4(var_48c, 0x49ecd5, frame.subarray(FR - 0x118));
            if (eax > 0) {                                           // 0x46762c: test eax, eax; jle 0x467642 (signed)
                // 0x467630..0x46763c: push &[ebp-0x118]; mov ecx, [ebp-0x18]; call [vtable+0x178]
                var_18.setUnitName(frame.subarray(FR - 0x118));
            }
            // 0x467642..0x467659: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
            sub_46a3a4(var_48c, 0x49ec97, buf);
            // 0x46765c..0x467672: strcmp(buf, "UNIT"); jne 0x46768a
            // 0x467674..0x467684: feof(fp); je 0x467544
        } while (sub_4691c0(buf, 0x49ec15) === 0 && sub_404b90(var_48c) === 0);
    }

    // ---- ALLIANCE section ----
    // 0x46768a..0x4676a0: strcmp(buf, 0x49ec1a "ALLIANCE"); jne 0x46776f
    // 0x4676a6..0x4676b6: feof(fp); jne 0x46776f
    if (sub_4691c0(buf, 0x49ec1a) === 0 && sub_404b90(var_48c) === 0) {
        do {
            // 0x4676bc..0x4676d4: fscanf(fp, 0x49ece2 " %d %d ", &[ebp-0x10], &[ebp-0xe]); add esp, 0x10
            eax = sub_46a3a4(var_48c, 0x49ece2, stackDwordRef(frame, FR - 0x10), stackDwordRef(frame, FR - 0xe));
            if (eax !== 2) {                                         // 0x4676d7..0x4676de: mov ecx, 2; cmp eax, ecx; jne 0x467d1b
                sub_437280(0x49ee09, 0x10b);                         // 0x467d1b..0x467d25: "Syntax error in alliance desc.", 0x10b
                sub_46ae64(var_48c);                                 // 0x467d2a..0x467d30: fclose(fp)
                return 0;                                            // 0x467d38
            }
            // 0x4676e4..0x4676ed: push dword [ebp-0x10]; push esi; call 0x467050; mov ebx, eax
            ebx = sub_467050(esi, rd32(frame, FR - 0x10));
            // 0x4676ef..0x4676fa: push dword [ebp-0xe]; push esi; call 0x467050; mov edi, eax; add esp, 0x10
            edi = sub_467050(esi, rd32(frame, FR - 0xe));
            if (ebx === 0 || edi === 0) {                            // 0x4676fd..0x467707: test ebx/edi; je 0x467d41
                sub_437280(0x49ee09, 0x116);                         // 0x467d41..0x467d4b: "Syntax error in alliance desc.", 0x116
                sub_46ae64(var_48c);                                 // 0x467d50..0x467d56: fclose(fp)
                return 0;                                            // 0x467d5e
            }
            ebx.vtdc(edi, 2);                           // 0x46770d..0x467714: push 2; push edi; mov ecx, ebx; call [vtable+0xdc]
            edi.vtdc(ebx, 2);                           // 0x46771a..0x467721: push 2; push ebx; mov ecx, edi; call [vtable+0xdc]
            // 0x467727..0x46773e: fscanf(fp, 0x49ec97 " %s ", buf); add esp, 0xc
            sub_46a3a4(var_48c, 0x49ec97, buf);
            // 0x467741..0x467757: strcmp(buf, "ALLIANCE"); jne 0x46776f
            // 0x467759..0x467769: feof(fp); je 0x4676bc
        } while (sub_4691c0(buf, 0x49ec1a) === 0 && sub_404b90(var_48c) === 0);
    }

    // ---- BRIBEADVANCE section ----
    // 0x46776f..0x467785: strcmp(buf, 0x49ec23 "BRIBEADVANCE"); jne 0x46779d
    // 0x467787..0x467797: feof(fp); je 0x467d67
    if (sub_4691c0(buf, 0x49ec23) === 0 && sub_404b90(var_48c) === 0) {
        do {
            // 0x467d67..0x467d87: fscanf(fp, 0x49ee28 " %d %d %f %ld ", &[ebp-0xc], &[ebp-0xa], &[ebp-0x4], &[ebp-0x8]);
            // add esp, 0x18
            eax = sub_46a3a4(var_48c, 0x49ee28, stackDwordRef(frame, FR - 0xc), stackDwordRef(frame, FR - 0xa),
                stackFloatRef(frame, FR - 0x4), stackDwordRef(frame, FR - 0x8));
            if (eax !== 4) {                                         // 0x467d8a: cmp eax, 4; jne 0x467eb6
                sub_437280(0x49ee9c, 0x128);                         // 0x467eb6..0x467ec0: "Syntax error in bribeadvance desc.", 0x128
                sub_46ae64(var_48c);                                 // 0x467ec5..0x467ecb: fclose(fp)
                return 0;                                            // 0x467ed3
            }
            // 0x467d93..0x467d9f: push dword [ebp-0xc]; push esi; call 0x467050; add esp, 8; mov ebx, eax
            ebx = sub_467050(esi, rd32(frame, FR - 0xc));
            if (ebx === 0) {                                         // 0x467da1: test ebx, ebx; je 0x467edc
                sub_437280(0x49eebf, 0x132);                         // 0x467edc..0x467ee6: "Invalid player id in bribeadvance desc.", 0x132
                sub_46ae64(var_48c);                                 // 0x467eeb..0x467ef1: fclose(fp)
                return 0;                                            // 0x467ef9
            }
            // 0x467da9..0x467db5: push dword [ebp-0x4] (float32); push movsx word [ebp-0xa]; mov ecx, ebx; call [vtable+0xc4]
            ebx.setFavourPoints(rd16s(frame, FR - 0xa), stackFloatRef(frame, FR - 0x4).get());
            // 0x467dbb..0x467dc7: push dword [ebp-0x8]; push movsx word [ebp-0xa]; mov ecx, ebx; call [vtable+0xc8]
            ebx.vtc8(rd16s(frame, FR - 0xa), rd32(frame, FR - 0x8));
            // 0x467dcd..0x467de4: fscanf(fp, 0x49ee37 " %s ", buf); add esp, 0xc
            sub_46a3a4(var_48c, 0x49ee37, buf);
            // 0x467de7..0x467dfd: strcmp(buf, 0x49ec23 "BRIBEADVANCE"); jne 0x46779d
            // 0x467e03..0x467e13: feof(fp); je 0x467d67; jmp 0x46779d
        } while (sub_4691c0(buf, 0x49ec23) === 0 && sub_404b90(var_48c) === 0);
    }

    // 0x46779d..0x4677a3: push dword [ebp-0x48c]; call 0x46ae64 (fclose) (slot cleaned at 0x4677f1)
    sub_46ae64(var_48c);
    ebx = sub_46a378(0x4);                                           // 0x4677a8..0x4677aa: push 4; call operator new
    zeroInit(ebx, 'CNetMsg_49140c');                                 // decision X2 (ctor sub_463f81 = CNetMsg_49140c)
    if (ebx) {                                                       // 0x4677b4: test ebx, ebx; je 0x4677c1
        ebx = sub_463f81(ebx);                                       // 0x4677b8..0x4677ba: mov ecx, ebx; call 0x463f81
    }
    sub_43c198(esi, ebx);                                            // 0x4677c1..0x4677c4: push ebx; mov ecx, esi; call 0x43c198
    edi = sub_46a378(0x4);                                           // 0x4677c9..0x4677cb: push 4; call operator new
    zeroInit(edi, 'CNetMsg_491424');                                 // decision X2 (ctor sub_4640f0 = CNetMsg_491424)
    if (edi) {                                                       // 0x4677d5: test edi, edi; je 0x4677e2
        edi = sub_4640f0(edi);                                       // 0x4677d9..0x4677db: mov ecx, edi; call 0x4640f0
    }
    sub_43c198(esi, edi);                                            // 0x4677e2..0x4677e5: push edi; mov ecx, esi; call 0x43c198
    sub_43b1d8(esi);                                                 // 0x4677ea..0x4677ec: mov ecx, esi; call 0x43b1d8
    return 1;                                                        // 0x4677f4: mov eax, 1
}

// Port of sub_468006 — PseudoC-result/sub_468006.c; ghidra fcn.00468006.c; disasm 0x468006
// cdecl (plain ret): s0 = section name (char*), s1 = file name (char*), s2 = output buffer (char*, edi),
// s3 = buffer size (word, movsx [ebp+0x14]). Finds the token s0 in the file, skips " {", and copies the following
// characters up to '}' / EOF / s3-1 chars into s2 (NUL-terminated). Returns 1 on success, 0 otherwise.
export function sub_468006(s0, s1, s2, s3) {
    let esi = s0;                                                    // 0x468012: mov esi, [ebp+8]
    const edi = s2;                                                  // 0x468015: mov edi, [ebp+0x10]
    // 0x468018..0x468025: push 0x49eee7 ("r"); push [ebp+0xc]; call 0x46af58 (fopen); add esp, 8
    const ebx = sub_46af58(s1, 0x49eee7);
    if (ebx === 0) {                                                 // 0x46802a: test ebx, ebx; jne 0x468049
        sub_437280(0x49eee9, 0x152);                                 // 0x46802e..0x468038: "Couldn't open episode file.", 0x152
        return 0;                                                    // 0x468040: xor eax, eax
    }
    const var_104 = new Uint8Array(0x104);                           // [ebp-0x104]: token buffer (sub esp, 0x104 @0x468009)
    for (;;) {
        // 0x468049..0x46805b: fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x104]); add esp, 0xc
        // UNVERIFIED: original can overflow [ebp-0x104] here (unbounded %s, X8)
        sub_46a3a4(ebx, 0x49ee37, var_104);
        // 0x46805e..0x468070: push esi; push &[ebp-0x104]; call 0x4691c0 (strcmp); test eax, eax; je 0x46807f
        if (sub_4691c0(var_104, esi) === 0) break;
        // 0x468072..0x46807d: push ebx; call 0x404b90 (feof); test eax, eax; je 0x468049
        if (sub_404b90(ebx) !== 0) break;
    }
    // 0x46807f..0x46808a: push ebx; call 0x404b90 (feof); test eax, eax; jne 0x4680db
    if (sub_404b90(ebx) !== 0) {
        sub_46ae64(ebx);                                             // 0x4680db..0x4680dc: push ebx; call 0x46ae64 (fclose)
        return 0;                                                    // 0x4680e4: xor eax, eax
    }
    sub_46a3a4(ebx, 0x49ef05);                                       // 0x46808c..0x468092: fscanf(ebx, 0x49ef05 " {")
    esi = 0;                                                         // 0x468097: xor esi, esi (si = char count)
    let var_4 = sub_46cf88(ebx);                                     // 0x46809c..0x4680a5: push ebx; call 0x46cf88 (fgetc); [ebp-4] = eax
    // 0x4680a8..0x4680bd: cmp eax, -1; je 0x4680bf; cmp eax, 0x7d; je 0x4680bf;
    // movsx edx, word [ebp+0x14]; dec edx; cmp edx, esi; jg 0x4680ed (signed)
    if (var_4 !== -1 && var_4 !== 0x7d && (lo16s(s3) - 1) > esi) {
        for (;;) {
            // 0x4680ed..0x4680f3: mov cl, byte [ebp-4]; movsx edx, si; mov byte [edx+edi], cl
            edi[lo16s(esi)] = var_4 & 0xff;
            esi = setLo16(esi, esi + 1);                             // 0x4680f6: inc si
            var_4 = sub_46cf88(ebx);                                 // 0x4680f8..0x468101: push ebx; call 0x46cf88 (fgetc); [ebp-4] = eax
            if (var_4 === -1) break;                                 // 0x468104..0x46810b: cmp eax, -1; je 0x4680bf
            if (var_4 === 0x7d) break;                               // 0x46810d..0x468110: cmp eax, 0x7d; je 0x4680bf
            // 0x468112..0x46811c: movsx edx, word [ebp+0x14]; dec edx; movsx ecx, si; cmp edx, ecx; jg 0x4680ed
            if (!((lo16s(s3) - 1) > lo16s(esi))) break;              // 0x46811e: jmp 0x4680bf
        }
    }
    // 0x4680bf..0x4680c2: movsx ecx, si; mov byte [ecx+edi], 0
    edi[lo16s(esi)] = 0;
    sub_46ae64(ebx);                                                 // 0x4680c6..0x4680c7: push ebx; call 0x46ae64 (fclose)
    return 1;                                                        // 0x4680cf: mov eax, 1
}

// Port of sub_468120 — PseudoC-result/sub_468120.c; ghidra fcn.00468120.c; disasm 0x468120
// cdecl (plain ret): s0 = file name (char*), s1 = output buffer (char*). s2 is the orphan slot the only caller
// pushes (0x4646df, _abi.json notes); it is never read. Finds the "MAP" token and reads the next token into s1.
// Returns 1 on success, 0 otherwise.
export function sub_468120(s0, s1, s2) {
    // 0x46812a..0x468137: push 0x49eee7 ("r"); push [ebp+8]; call 0x46af58 (fopen); add esp, 8
    const ebx = sub_46af58(s0, 0x49eee7);
    if (ebx === 0) {                                                 // 0x46813c: test ebx, ebx; jne 0x468159
        sub_437280(0x49eee9, 0x179);                                 // 0x468140..0x46814a: "Couldn't open episode file.", 0x179
        return 0;                                                    // 0x468152: xor eax, eax
    }
    const var_100 = new Uint8Array(0x100);                           // [ebp-0x100]: token buffer (sub esp, 0x100 @0x468123)
    for (;;) {
        // 0x468159..0x46816b: fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x100]); add esp, 0xc
        // UNVERIFIED: original can overflow [ebp-0x100] here (unbounded %s, X8)
        sub_46a3a4(ebx, 0x49ee37, var_100);
        // 0x46816e..0x468184: strcmp(&[ebp-0x100], 0x49ef08 "MAP"); test eax, eax; je 0x468193
        if (sub_4691c0(var_100, 0x49ef08) === 0) break;
        // 0x468186..0x468191: push ebx; call 0x404b90 (feof); test eax, eax; je 0x468159
        if (sub_404b90(ebx) !== 0) break;
    }
    // 0x468193..0x46819e: push ebx; call 0x404b90 (feof); test eax, eax; jne 0x4681c1
    if (sub_404b90(ebx) !== 0) {
        sub_46ae64(ebx);                                             // 0x4681c1..0x4681c2: push ebx; call 0x46ae64 (fclose)
        return 0;                                                    // 0x4681ca: xor eax, eax
    }
    // 0x4681a0..0x4681a9: push [ebp+0xc]; push 0x49ee37 (" %s "); push ebx; call 0x46a3a4 (fscanf)
    // UNVERIFIED: original can overflow the caller's buffer s1 here (unbounded %s, X8)
    sub_46a3a4(ebx, 0x49ee37, s1);
    sub_46ae64(ebx);                                                 // 0x4681ae..0x4681af: push ebx; call 0x46ae64 (fclose); add esp, 0x10
    return 1;                                                        // 0x4681b7: mov eax, 1
}

// Port of sub_468210 — PseudoC-result/sub_468210.c; ghidra fcn.00468210.c; disasm 0x468210
// Empty body (push ebp / mov ebp,esp / pop ebp / ret); no inputs read.
export function sub_468210() {
    // 0x468214: ret
    return; // eax not set: original returns caller's stale eax
}

// Port of sub_468370 — PseudoC-result/sub_468370.c; ghidra fcn.00468370.c; disasm 0x468370
// cdecl (plain ret): s0 = character code. For 0x20..0x7e returns the dword at 0x49ef10 + 4*s0 (read-only table,
// _globals.json 0x49ef10 "mutable": false), otherwise returns s0 unchanged.
export function sub_468370(s0) {
    const ecx = s0;                                                  // 0x468373: mov ecx, [ebp+8]
    // 0x468376..0x46837e: cmp ecx, 0x7e; jg 0x468380; cmp ecx, 0x20; jge 0x468384 (signed)
    if (ecx > 0x7e || ecx < 0x20) {
        return ecx;                                                  // 0x468380: mov eax, ecx
    }
    return ro_i32(0x49ef10 + Math.imul(ecx, 4));                     // 0x468384: mov eax, [4*ecx + 0x49ef10]
}
