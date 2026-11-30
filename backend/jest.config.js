module.exports = {
  roots: ['<rootDir>/src'],
  testEnvironment: 'node',
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }] },
  moduleFileExtensions: ['ts', 'js'],
  testRegex: '.*\\.(spec|test)\\.ts$',
};
