import { resolve } from 'node:path';

import { buildSea } from './sea.js';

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
export function SeaEsbuildPlugin(options = {}) {
  return {
    name: 'sea-plugin-esbuild',

    setup(build) {
      build.onEnd(async (result) => {
        // Do not package an unsuccessful build.
        if (result.errors.length) {
          return;
        }

        try {
          const {
            outfile,
            outdir,
            absWorkingDir,
            write
          } = build.initialOptions;

          if (write === false) {
            throw new Error(
              'SeaEsbuildPlugin requires esbuild ' +
              'to write its output to disk.'
            );
          }

          const workingDir =
            absWorkingDir || process.cwd();

          // Preserve the existing bundle.js fallback.
          const input = outfile
            ? resolve(workingDir, outfile)
            : resolve(
                workingDir,
                outdir || '.',
                'bundle.js'
              );

          await buildSea({
            ...options,
            input
          });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : String(error);

          return {
            errors: [
              {
                text: `SeaEsbuildPlugin error: ${message}`,
                pluginName: 'sea-plugin-esbuild'
              }
            ]
          };
        }
      });
    }
  };
}
