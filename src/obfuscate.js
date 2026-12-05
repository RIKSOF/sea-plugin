import { readFile, writeFile } from 'node:fs/promises';

/**
 * Obfuscate an existing JavaScript bundle.
 *
 * @param {{
 *   input: string,
 *   output?: string
 * }} options
 *
 * @returns {Promise<string>}
 */
export async function obfuscate(options) {
  const { input, output = input } = options;

  const { default: JavaScriptObfuscator } =
    await import('javascript-obfuscator');

  const source = await readFile(input, 'utf8');

  const result = JavaScriptObfuscator.obfuscate(
    source,
    {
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
    }
  );

  await writeFile(
    output,
    result.getObfuscatedCode(),
    'utf8'
  );

  return output;
}