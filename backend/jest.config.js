process.loadEnvFile(".env.test");

/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  maxWorkers: 1,
  extensionsToTreatAsEsm: [".ts"],
  transform: { "^.+\\.ts$": ["@swc/jest"] },
  testMatch: ["**/*.test.ts"],
  globalSetup: "<rootDir>/src/test/global-setup.ts",
};