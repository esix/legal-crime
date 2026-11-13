// Process termination. exit, abort and assert run their C-runtime side effects and then throw a HostExit,
// because ExitProcess never returns. Only the top-level host loop catches it.
export class HostExit extends Error {
    readonly code: number;

    constructor(code: number, reason: string) {
        super(reason + " (exit code " + (code | 0) + ")");
        this.name = "HostExit";
        this.code = code | 0;
    }
}
