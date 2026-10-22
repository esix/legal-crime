// Game static constructor reached only through the CRT initializer table (crt-library.md §2.3 step 8), so it
// was missing from _abi.json / _port_plan.json. Disassembly docs/disasm/capone_text.dis is the only evidence
// (no PseudoC sub_ file).
// <imports>
import { G } from "../runtime/globals.js";
import { atexit } from "./crt.js";
// </imports>

// Port of sub_41edf3 — PseudoC-result/sub_41edf3.c (absent); ghidra fcn.0041edf3.c (absent); disasm 0x41edf3
// cdecl, no params; eax = the atexit result (nothing after the call writes eax).
/** Static initializer: constructs the global CD audio object and registers its atexit dtor. */
export function constructCDAudioGlobal() {
    G.data_4a0e54.initCDAudio();                          // 0x41edf6..0x41edfb: mov ecx, 0x4a0e54; call 0x460846 (CCDAudio ctor)
    return atexit(0x41ede4);                        // 0x41ee00..0x41ee0a: push 0x41ede4; call 0x46c1c0 (atexit); add esp, 4; eax = atexit's result
}
