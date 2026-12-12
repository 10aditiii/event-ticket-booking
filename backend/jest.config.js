/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',          // compile .ts test files with ts-jest
  testEnvironment: 'node',    // backend tests run in Node (not a browser)
  roots: ['<rootDir>/tests'], // only look for tests inside /tests
  clearMocks: true,           // reset mocks between tests so they don't leak
};