// CCTCPGameCommunication — vtable 0x48d824, base CGameCommunication.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CGameCommunication } from "./classes.ts";
// </imports>

// vtable 0x48d824
export class CCTCPGameCommunication extends CGameCommunication {
    destroy(..._args: any[]) { return deadCode('sub_444790'); }   // not ported (dead code)

    openSocket(..._args: any[]) { return deadCode('sub_4441a8'); }   // not ported (dead code)

    isOpen(..._args: any[]) { return deadCode('sub_444240'); }   // not ported (dead code)

    start(..._args: any[]) { return deadCode('sub_444258'); }   // not ported (dead code)

    runThreadLoop(..._args: any[]) { return deadCode('sub_444563'); }   // not ported (dead code)

    receiveGamePacket(..._args: any[]) { return deadCode('sub_4443c7'); }   // not ported (dead code)

    receiveMessagePacket(..._args: any[]) { return deadCode('sub_444426'); }   // not ported (dead code)

    stop(..._args: any[]) { return deadCode('sub_4446a5'); }   // not ported (dead code)

    sendPacket(..._args: any[]) { return deadCode('sub_4446f0'); }   // not ported (dead code)
}
