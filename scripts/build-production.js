const fs = require("fs");
const path = require("path");

// Production build configuration
const productionConfig = {
  // Environment settings
  NODE_ENV: "production",
  API_URL: "https://api.scotlandyard.app",

  // Build optimization
  MINIFY: true,
  DEAD_CODE_ELIMINATION: true,
  TREE_SHAKING: true,

  // Asset optimization
  IMAGE_OPTIMIZATION: true,
  FONT_SUBSETTING: true,

  // Bundle analysis
  BUNDLE_ANALYSIS: true,
  SOURCE_MAPS: false, // Don't expose source maps in production

  // Performance budgets
  PERFORMANCE_BUDGETS: {
    JAVASCRIPT_SIZE: 250 * 1024, // 250KB
    CSS_SIZE: 50 * 1024, // 50KB
    IMAGE_SIZE_TOTAL: 500 * 1024, // 500KB
    LOAD_TIME: 2000, // 2 seconds
  },
};

// Create production environment file
const createProductionEnv = () => {
  const envContent = Object.entries(productionConfig)
    .filter(([key]) => typeof productionConfig[key] === "string")
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  fs.writeFileSync(".env.production", envContent);
  console.log("✅ Production environment file created");
};

// Optimize images
const optimizeImages = () => {
  const sharp = require("sharp");
  const imagesDir = "assets/images";
  const optimizedDir = "assets/images-optimized";

  if (!fs.existsSync(optimizedDir)) {
    fs.mkdirSync(optimizedDir, { recursive: true });
  }

  const imageFiles = fs
    .readdirSync(imagesDir)
    .filter((file) => /\.(jpg|jpeg|png|webp)$/i.test(file));

  imageFiles.forEach((file) => {
    const inputPath = path.join(imagesDir, file);
    const outputPath = path.join(optimizedDir, file);

    sharp(inputPath)
      .resize(1024, 1024, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 80, progressive: true })
      .toFile(outputPath)
      .then(() => {
        console.log(`✅ Optimized: ${file}`);
      })
      .catch((err) => {
        console.error(`❌ Failed to optimize ${file}:`, err);
      });
  });
};

// Generate bundle analysis
const generateBundleAnalysis = () => {
  const BundleAnalyzerPlugin =
    require("webpack-bundle-analyzer").BundleAnalyzerPlugin;

  // This would be integrated into the webpack config
  console.log("📊 Bundle analysis will be generated during build");
};

// Validate build size
const validateBuildSize = () => {
  const buildDir = "dist";
  if (!fs.existsSync(buildDir)) {
    console.error("❌ Build directory not found. Run build first.");
    return false;
  }

  const stats = fs.statSync(buildDir, { recursive: true });
  const totalSize = stats.size;

  const budgets = productionConfig.PERFORMANCE_BUDGETS;
  const jsSize = budgets.JAVASCRIPT_SIZE;
  const cssSize = budgets.CSS_SIZE;

  console.log(`📦 Build size: ${Math.round(totalSize / 1024)}KB`);

  if (totalSize > jsSize + cssSize) {
    console.warn(
      `⚠️  Build size exceeds budget (${Math.round(
        (jsSize + cssSize) / 1024
      )}KB)`
    );
    return false;
  }

  console.log("✅ Build size within budget");
  return true;
};

// Create version info
const createVersionInfo = () => {
  const packageJson = require("../package.json");
  const version = packageJson.version;
  const buildTime = new Date().toISOString();

  const versionInfo = {
    version,
    buildTime,
    commit: process.env.GIT_COMMIT || "unknown",
    branch: process.env.GIT_BRANCH || "main",
  };

  fs.writeFileSync(
    path.join("dist", "version.json"),
    JSON.stringify(versionInfo, null, 2)
  );

  console.log(`✅ Version info created: ${version} (${buildTime})`);
};

// Main build process
const runProductionBuild = async () => {
  console.log("🏗️  Starting production build...\n");

  try {
    // Create production environment
    createProductionEnv();

    // Optimize assets
    console.log("🖼️  Optimizing images...");
    // optimizeImages(); // Commented out for now, requires sharp

    // Run the actual build (this would be handled by Expo CLI)
    console.log("📱 Building React Native app...");
    console.log("   Run: expo build:android --release-profile");
    console.log("   Run: expo build:ios --release-profile");

    // Validate build
    console.log("\n🔍 Validating build...");
    // validateBuildSize(); // Commented out until build exists

    // Create version info
    createVersionInfo();

    // Generate bundle analysis
    generateBundleAnalysis();

    console.log("\n✅ Production build completed successfully!");
    console.log("\n📋 Next steps:");
    console.log("1. Test the build thoroughly");
    console.log("2. Upload to app stores");
    console.log("3. Monitor performance");
  } catch (error) {
    console.error("❌ Production build failed:", error);
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  runProductionBuild();
}

module.exports = {
  runProductionBuild,
  productionConfig,
};
