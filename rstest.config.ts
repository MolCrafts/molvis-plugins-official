import { pluginReact } from "@rsbuild/plugin-react";
import { defineConfig } from "@rstest/core";
import { molvisNodeRstest } from "./rstest.molvis-node";

export default defineConfig({
  // The automatic JSX runtime, as in the build: dependencies' TSX does not import React.
  plugins: [pluginReact()],
  include: ["src/**/*.test.ts"],
  testEnvironment: "node",
  testTimeout: 10_000,
  ...molvisNodeRstest,
});
