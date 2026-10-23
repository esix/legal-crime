// COM interfaces of the DirectSound host objects (methods in SDK vtable order, camelCase; see com.ts).
// Arguments and results are untyped: the game passes raw values as the original did.
export interface IDirectSoundBuffer {
    queryInterface(...args: any[]): any;
    addRef(...args: any[]): any;
    release(...args: any[]): any;
    getCaps(...args: any[]): any;
    getCurrentPosition(...args: any[]): any;
    getFormat(...args: any[]): any;
    getVolume(...args: any[]): any;
    getPan(...args: any[]): any;
    getFrequency(...args: any[]): any;
    getStatus(...args: any[]): any;
    initialize(...args: any[]): any;
    lock(...args: any[]): any;
    play(...args: any[]): any;
    setCurrentPosition(...args: any[]): any;
    setFormat(...args: any[]): any;
    setVolume(...args: any[]): any;
    setPan(...args: any[]): any;
    setFrequency(...args: any[]): any;
    stop(...args: any[]): any;
    unlock(...args: any[]): any;
    restore(...args: any[]): any;
    [field: string]: any;
}
export interface IDirectSound {
    queryInterface(...args: any[]): any;
    addRef(...args: any[]): any;
    release(...args: any[]): any;
    createSoundBuffer(...args: any[]): any;
    getCaps(...args: any[]): any;
    duplicateSoundBuffer(...args: any[]): any;
    setCooperativeLevel(...args: any[]): any;
    compact(...args: any[]): any;
    getSpeakerConfig(...args: any[]): any;
    setSpeakerConfig(...args: any[]): any;
    initialize(...args: any[]): any;
    [field: string]: any;
}
