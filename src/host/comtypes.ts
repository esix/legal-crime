// COM interfaces of the DirectDraw/DirectSound host objects (methods in SDK vtable order, camelCase; see com.ts).
// Arguments and results are untyped: the game passes raw values as the original did.
export interface IDirectDrawSurface {
    queryInterface(...args: any[]): any;
    addRef(...args: any[]): any;
    release(...args: any[]): any;
    addAttachedSurface(...args: any[]): any;
    addOverlayDirtyRect(...args: any[]): any;
    blt(...args: any[]): any;
    bltBatch(...args: any[]): any;
    bltFast(...args: any[]): any;
    deleteAttachedSurface(...args: any[]): any;
    enumAttachedSurfaces(...args: any[]): any;
    enumOverlayZOrders(...args: any[]): any;
    flip(...args: any[]): any;
    getAttachedSurface(...args: any[]): any;
    getBltStatus(...args: any[]): any;
    getCaps(...args: any[]): any;
    getClipper(...args: any[]): any;
    getColorKey(...args: any[]): any;
    getDC(...args: any[]): any;
    getFlipStatus(...args: any[]): any;
    getOverlayPosition(...args: any[]): any;
    getPalette(...args: any[]): any;
    getPixelFormat(...args: any[]): any;
    getSurfaceDesc(...args: any[]): any;
    initialize(...args: any[]): any;
    isLost(...args: any[]): any;
    lock(...args: any[]): any;
    releaseDC(...args: any[]): any;
    restore(...args: any[]): any;
    setClipper(...args: any[]): any;
    setColorKey(...args: any[]): any;
    setOverlayPosition(...args: any[]): any;
    setPalette(...args: any[]): any;
    unlock(...args: any[]): any;
    updateOverlay(...args: any[]): any;
    updateOverlayDisplay(...args: any[]): any;
    updateOverlayZOrder(...args: any[]): any;
    [field: string]: any;
}
export interface IDirectDrawPalette {
    queryInterface(...args: any[]): any;
    addRef(...args: any[]): any;
    release(...args: any[]): any;
    getCaps(...args: any[]): any;
    getEntries(...args: any[]): any;
    initialize(...args: any[]): any;
    setEntries(...args: any[]): any;
    [field: string]: any;
}
export interface IDirectDraw {
    queryInterface(...args: any[]): any;
    addRef(...args: any[]): any;
    release(...args: any[]): any;
    compact(...args: any[]): any;
    createClipper(...args: any[]): any;
    createPalette(...args: any[]): any;
    createSurface(...args: any[]): any;
    duplicateSurface(...args: any[]): any;
    enumDisplayModes(...args: any[]): any;
    enumSurfaces(...args: any[]): any;
    flipToGDISurface(...args: any[]): any;
    getCaps(...args: any[]): any;
    getDisplayMode(...args: any[]): any;
    getFourCCCodes(...args: any[]): any;
    getGDISurface(...args: any[]): any;
    getMonitorFrequency(...args: any[]): any;
    getScanLine(...args: any[]): any;
    getVerticalBlankStatus(...args: any[]): any;
    initialize(...args: any[]): any;
    restoreDisplayMode(...args: any[]): any;
    setCooperativeLevel(...args: any[]): any;
    setDisplayMode(...args: any[]): any;
    waitForVerticalBlank(...args: any[]): any;
    [field: string]: any;
}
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
