//
// sri sri guru gauranga jayatah
//

module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testPathIgnorePatterns: ['/lib/', '/node_modules/'],
  // Keep memory usage bounded: jest defaults to one worker per CPU core, which
  // can exhaust the machine when run alongside other tools (e.g. coding agents).
  maxWorkers: 2,
};
