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
export function obfuscate(config: {
  input: string;
  output?: string;
  options?: ObfuscatorOptions;
}): Promise<string>;
export type ObfuscatorOptions =
  import('javascript-obfuscator').ObfuscatorOptions;
