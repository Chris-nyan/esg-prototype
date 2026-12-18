// Server build only: must be imported before any PDF component so fonts resolve to files on disk.
// In the CommonJS bundle, __dirname is server/src/renderers (fonts are copied next to it).
/* global __dirname */
globalThis.__RECYGLO_FONT_DIR__ = `${__dirname}/fonts`;
