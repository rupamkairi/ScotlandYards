const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Add support for WASM files
config.resolver.assetExts.push("wasm");

// Handle expo-sqlite web WASM imports - use a safer approach
try {
  config.resolver.alias = {
    ...config.resolver.alias,
    "./wa-sqlite/wa-sqlite.wasm": false, // Disable the problematic import
  };
} catch (error) {
  console.warn("Could not set metro resolver alias:", error);
}

module.exports = config;
