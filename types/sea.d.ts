/**
 * Generate SEA executables from an existing JavaScript bundle.
 *
 * @param {SeaBuildOptions} buildOptions
 *
 * @returns {Promise<string[]>}
 *   Paths to the generated executables.
 */
export function buildSea(buildOptions: SeaBuildOptions): Promise<string[]>;
export type SeaBuildOptions = import('./options.js').SeaBuildOptions;
