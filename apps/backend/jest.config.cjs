const { defaultsESM } = require("ts-jest/presets");

/** @type {import('jest').Config} */
module.exports = {
  ...defaultsESM,
  preset: "ts-jest/presets/default-esm",
  testEnvironment: "node",
  rootDir: ".",
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  extensionsToTreatAsEsm: [".ts"],
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: "<rootDir>/tsconfig.json",
      },
    ],
  },
  moduleNameMapper: {
    "^@cliniq/shared$": "<rootDir>/../../packages/shared/src/index.ts",
    "^@cliniq/shared/(.*)$": "<rootDir>/../../packages/shared/src/$1",
  },
};
