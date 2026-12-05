import { readFile, writeFile } from 'node:fs/promises';
import { wrap } from 'node:module';
import { dirname, join } from 'node:path';

/**
 * Reserved SEA asset name for application bytecode.
 */
export const BYTECODE_ASSET = '__sea_application.jsc';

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
export async function generateBytecode(options) {
  const { input, outputPath } = options;

  /** @type {typeof import('bytenode')} */
  const bytenode = require('bytenode');

  /** @type {typeof import('esbuild')} */
  const esbuild = require('esbuild');

  const bytecodePath = join(
    outputPath,
    'application.jsc'
  );

  const bootstrapPath = join(
    outputPath,
    'bootstrap.cjs'
  );

  // Read the application bundle.
  const source = await readFile(input, 'utf8');

  // Remove a shebang if present.
  const code = source.replace(/^#![^\r\n]*/, '');

  // Compile the application as a CommonJS module.
  const bytecode = bytenode.compileCode(
    wrap(code)
  );

  await writeFile(bytecodePath, bytecode);

  // Resolve the installed Bytenode package.
  const bytenodePath = require.resolve('bytenode');

  // Bundle the Bytenode runtime so that the generated
  // executable does not require Bytenode to be installed.
  const runtime = await esbuild.build({
    stdin: {
      contents: `
        module.exports = require(
          ${JSON.stringify(bytenodePath)}
        );
      `,
      resolveDir: dirname(bytenodePath)
    },

    bundle: true,
    platform: 'node',
    format: 'iife',
    globalName: '__seaBytenode',

    write: false,
    minify: true,

    legalComments: 'none',

    // Electron is not required for Node.js SEA.
    external: ['electron']
  });

  // Generate the SEA entry point.
  //
  // Pass the original SEA CommonJS context to the
  // application to preserve existing runtime semantics.
  const bootstrap = `
${runtime.outputFiles[0].text}

const { getAsset } = require('node:sea');

const applicationBytecode = Buffer.from(
  new Uint8Array(
    getAsset(${JSON.stringify(BYTECODE_ASSET)})
  )
);

const application = __seaBytenode.runBytecode(
  applicationBytecode
);

if (typeof application !== 'function') {
  throw new Error('Invalid SEA application bytecode.');
}

application.call(
  module.exports,
  module.exports,
  require,
  module,
  __filename,
  __dirname
);
`;

  await writeFile(
    bootstrapPath,
    bootstrap,
    'utf8'
  );

  return {
    main: bootstrapPath,

    assets: {
      [BYTECODE_ASSET]: bytecodePath
    }
  };
}