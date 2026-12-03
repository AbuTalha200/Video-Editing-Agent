/**
 * Remotion CLI config — shared by `npm run studio` and render scripts.
 * The browser executable is resolved at runtime (see scripts/browser.ts) because
 * sandboxes and CI images rarely ship Chrome; a bundled one is used when present.
 */
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setConcurrency(2);
Config.setChromiumOpenGlRenderer("angle");
Config.setEntryPoint("src/Root.tsx");

// Keep the CLI from trying to phone home in offline sandboxes.
process.env.REMOTION_DISABLE_TELEMETRY = "1";
