const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files
  dir: './',
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/app/$1',
  },
}

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = async () => {
  const config = await createJestConfig(customJestConfig)()
  // react-markdown系はESMのため変換対象に含める
  config.transformIgnorePatterns = [
    '/node_modules/(?!.*(react-markdown|remark|mdast-util|micromark|hast-util|unist-util|vfile|character-entities|decode-named-character-reference|devlop|estree-util|html-url-attributes|property-information|space-separated-tokens|comma-separated-tokens|ccount|escape-string-regexp|markdown-table|trough|bail|is-plain-obj|zwitch|longest-streak|trim-lines|style-to-object|inline-style-parser|unified))',
    '^.+\\.module\\.(css|sass|scss)$',
  ]
  return config
}
