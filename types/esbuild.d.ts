/**
 * @typedef {import('./options.js').SeaOptions}
 *   SeaOptions
 */
/**
 * esbuild plugin that packages a Node.js application
 * into SEA executables.
 *
 * @param {SeaOptions} [options]
 *
 * @returns {import('esbuild').Plugin}
 */
export function SeaEsbuildPlugin(
  options?: SeaOptions,
): import('esbuild').Plugin;
export type SeaOptions = import('./options.js').SeaOptions;
