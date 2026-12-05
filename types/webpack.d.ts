/**
 * @typedef {import('./options.js').SeaOptions}
 *   SeaOptions
 */
/**
 * @typedef {import('webpack').Compiler}
 *   Compiler
 */
/**
 * Webpack plugin that packages a Node.js application
 * into SEA executables.
 */
export class SeaWebpackPlugin {
  /**
   * @param {SeaOptions} [options]
   */
  constructor(options?: SeaOptions);
  options: import('./options.js').SeaOptions;
  /**
   * @param {Compiler} compiler
   */
  apply(compiler: Compiler): void;
}
export type SeaOptions = import('./options.js').SeaOptions;
export type Compiler = import('webpack').Compiler;
