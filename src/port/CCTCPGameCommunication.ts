// CCTCPGameCommunication — vtable 0x48d824, base CGameCommunication.
// <imports>
import { sub_4441a8, sub_444240, sub_444258, sub_4443c7, sub_444426, sub_444563, sub_4446a5, sub_4446f0, sub_444790 } from "./_stubs.js";
import { CGameCommunication } from "./classes.ts";
// </imports>

// vtable 0x48d824
export class CCTCPGameCommunication extends CGameCommunication {
    destroy(..._args: any[]): any { return sub_444790(); }   // not ported (dead code)

    openSocket(..._args: any[]): any { return sub_4441a8(); }   // not ported (dead code)

    isOpen(..._args: any[]): any { return sub_444240(); }   // not ported (dead code)

    start(..._args: any[]): any { return sub_444258(); }   // not ported (dead code)

    runThreadLoop(..._args: any[]): any { return sub_444563(); }   // not ported (dead code)

    receiveGamePacket(..._args: any[]): any { return sub_4443c7(); }   // not ported (dead code)

    receiveMessagePacket(..._args: any[]): any { return sub_444426(); }   // not ported (dead code)

    stop(..._args: any[]): any { return sub_4446a5(); }   // not ported (dead code)

    sendPacket(..._args: any[]): any { return sub_4446f0(); }   // not ported (dead code)
}
