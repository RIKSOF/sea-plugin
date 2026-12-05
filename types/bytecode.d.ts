/**
 * Generate bytecode and a self-contained SEA bootstrap.
 *
 * @param {{
 *   input: string,
 *   outputPath: string
 * }} options
 *
 * @returns {Promise<{
 *   main: string,
 *   assets: Record<string, string>
 * }>}
 */
export function generateBytecode(options: {
  input: string;
  outputPath: string;
}): Promise<{
  main: string;
  assets: Record<string, string>;
}>;
/**
 * Reserved SEA asset name for application bytecode.
 */
export const BYTECODE_ASSET: '__sea_application.jsc';
