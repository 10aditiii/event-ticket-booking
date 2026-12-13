/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',          // compile .ts test files with ts-jest
  testEnvironment: 'node',    // backend tests run in Node (not a browser)
  roots: ['<rootDir>/tests'], // only look for tests inside /tests
  clearMocks: true,           // reset mocks between tests so they don't leak
  testTimeout: 20000,         // bcrypt is slow on purpose: headroom for slower laptops and CI
  // Measure coverage of application code only (not entry points, scripts or type files).
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/server.ts',
    '!src/config.ts',
    '!src/scripts/**',
    '!src/types/**',
  ],
  coverageThreshold: {
    global: { statements: 95, branches: 90, functions: 95, lines: 95 },
  },
};