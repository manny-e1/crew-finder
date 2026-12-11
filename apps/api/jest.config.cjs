module.exports = {
  globalSetup: '<rootDir>/test/globalSetup.cjs',
  setupFiles: ['<rootDir>/test/setup.cjs'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.tsx?$': '<rootDir>/test/typescript-transformer.cjs',
  },
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
};
