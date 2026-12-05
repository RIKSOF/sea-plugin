import { readFile, writeFile } from 'node:fs/promises';

/**
 * @typedef {import('javascript-obfuscator').ObfuscatorOptions}
 *   ObfuscatorOptions
 */

/**
 * Default JavaScript obfuscation settings.
 *
 * @type {ObfuscatorOptions}
 */
const DEFAULT_OBFUSCATION_OPTIONS = {
  target: 'node',

  compact: true,

  identifierNamesGenerator: 'hexadecimal',

  renameGlobals: false,
  renameProperties: false,

  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.75,

  controlFlowFlattening: false,
  deadCodeInjection: false,

  selfDefending: false,
  debugProtection: false,

  disableConsoleOutput: false,
  sourceMap: false
};

Object.freeze(DEFAULT_OBFUSCATION_OPTIONS);

/**
 * Obfuscate an existing JavaScript bundle.
 *
 * @param {{
 *   input: string,
 *   output?: string,
 *   options?: ObfuscatorOptions
 * }} config
 *
 * @returns {Promise<string>}
 */
export async function obfuscate(config) {
  const {
    input,
    output = input,
    options = {}
  } = config;

  /** @type {typeof import('javascript-obfuscator')} */
  const JavaScriptObfuscator =
    require('javascript-obfuscator');

  const source = await readFile(input, 'utf8');

  const result = JavaScriptObfuscator.obfuscate(
    source,
    {
      ...DEFAULT_OBFUSCATION_OPTIONS,
      ...options
    }
  );

  await writeFile(
    output,
    result.getObfuscatedCode(),
    'utf8'
  );

  return output;
}