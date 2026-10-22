// CGameInput_File — vtable 0x4764c4, base CGameInput.
// <imports>
import { sub_404d01, sub_404da7, sub_404df5, sub_404e23, sub_404e53, sub_404e81 } from "./_stubs.js";
import { CGameInput } from "./classes.ts";
// </imports>

// vtable 0x4764c4
export class CGameInput_File extends CGameInput {
    endRead(..._args: any[]): any { return sub_404da7(); }   // not ported (dead code)

    beginRead(..._args: any[]): any { return sub_404d01(); }   // not ported (dead code)

    readInt16(..._args: any[]): any { return sub_404e23(); }   // not ported (dead code)

    readInt32(..._args: any[]): any { return sub_404e53(); }   // not ported (dead code)

    readInt8(..._args: any[]): any { return sub_404df5(); }   // not ported (dead code)

    setFileName(..._args: any[]): any { return sub_404e81(); }   // not ported (dead code)

    vt24(...args: any[]): any { return (this as any).setFileName(...args); }   // call sites not yet resolved
}
