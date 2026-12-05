import { resolve } from 'node:path';

import { buildSea } from './sea.js';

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
  constructor(options = {}) {
    this.options = options;
  }

  /**
   * @param {Compiler} compiler
   */
  apply(compiler) {
    compiler.hooks.afterEmit.tapPromise(
      'SeaWebpackPlugin',

      async (compilation) => {
        if (compilation.errors.length) {
          return;
        }

        try {
          const outputOptions =
            compiler.options.output;

          const outputPath =
            outputOptions.path ?? process.cwd();

          // Identify the emitted JavaScript entry bundle.
          const files = [
            ...new Set(
              [...compilation.entrypoints.values()]
                .flatMap(
                  entry => entry.getFiles()
                )
                .filter(
                  file => /\.(js|cjs)$/.test(file)
                )
            )
          ];

          if (files.length !== 1) {
            throw new Error(
              'SeaWebpackPlugin requires exactly one ' +
              'CommonJS JavaScript entry bundle. ' +
              `Found ${files.length}.`
            );
          }

          const input = resolve(
            outputPath,
            files[0]
          );

          await buildSea({
            ...this.options,
            input
          });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : String(error);

          const wpErr =
            new compiler.webpack.WebpackError(
              `SeaWebpackPlugin error: ${message}`
            );

          compilation.errors.push(wpErr);
        }
      }
    );
  }
}