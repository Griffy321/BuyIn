const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Three's CommonJS entry file calls process.emitWarning, which doesn't exist on phones, and
// React Three Fiber's native build loads that file. So every import of three goes straight to
// the real code, which also guarantees only one copy of it is ever loaded.
const threeModule = path.resolve(__dirname, 'node_modules/three/build/three.module.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') {
    return { type: 'sourceFile', filePath: threeModule };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
