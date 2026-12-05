import {
  writeFile,
  copyFile,
  chmod,
  readFile,
  mkdtemp,
  rm,
  rename
} from 'node:fs/promises';

import {
  dirname,
  parse,
  resolve,
  join,
  basename
} from 'node:path';

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import {
  execPath,
  versions,
  platform
} from 'node:process';

import { inject } from 'postject';

import {
  getNativePlatform,
  normalizeOptions
} from './options.js';

import { obfuscate } from './obfuscate.js';

import {
  generateBytecode,
  BYTECODE_ASSET
} from './bytecode.js';

import { checkNodeInCache } from './node-cache.js';

import {
  downloadAndExtractNode
} from './node-downloader.js';

import {
  generateAssetsManifest
} from './assets-manifest.js';

const execFilePromise = promisify(execFile);

const SEA_FUSE =
  'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';

/**
 * @typedef {import('./options.js').SeaBuildOptions}
 *   SeaBuildOptions
 */

/**
 * Resolve the Node.js executable for a target platform.
 *
 * Use the installed Node.js executable for native builds.
 * Download or use a cached executable for other platforms.
 *
 * @param {string} target
 * @param {string} cachePath
 *
 * @returns {Promise<string>}
 */
async function resolveNodeExecutable(
  target,
  cachePath
) {
  if (target === getNativePlatform()) {
    console.log(
      `[sea-plugin] Using native Node.js: ${execPath}`
    );

    return execPath;
  }

  const nodeVersion = versions.node;

  let nodePath = await checkNodeInCache(
    nodeVersion,
    target,
    cachePath
  );

  if (!nodePath) {
    nodePath = await downloadAndExtractNode(
      nodeVersion,
      target,
      cachePath
    );
  }

  return nodePath;
}

/**
 * Remove an existing macOS signature.
 *
 * @param {string} executable
 */
async function removeMacSignature(executable) {
  try {
    await execFilePromise(
      'codesign',
      ['--display', executable]
    );
  } catch (error) {
    const message = String(
      error.stderr ?? error.message
    );

    if (message.includes('not signed at all')) {
      return;
    }

    throw error;
  }

  await execFilePromise(
    'codesign',
    ['--remove-signature', executable]
  );
}

/**
 * Apply and verify an ad-hoc macOS signature.
 *
 * @param {string} executable
 */
async function signMacExecutable(executable) {
  await execFilePromise(
    'codesign',
    ['--force', '--sign', '-', executable]
  );

  await execFilePromise(
    'codesign',
    ['--verify', '--strict', '--verbose=2', executable]
  );
}

/**
 * Generate a single SEA executable.
 *
 * @param {{
 *   target: string,
 *   main: string,
 *   configName: string,
 *   outputPath: string,
 *   workPath: string,
 *   assets: Record<string, string>,
 *   options: ReturnType<typeof normalizeOptions>
 * }} params
 *
 * @returns {Promise<string>}
 */
async function generateExecutable(params) {
  const {
    target,
    main,
    configName,
    outputPath,
    workPath,
    assets,
    options
  } = params;

  const isWin = target.startsWith('win');
  const isMac = target.startsWith('darwin');

  const exeName =
    `${configName}-${target}${isWin ? '.exe' : ''}`;

  const exeFilePath = resolve(
    outputPath,
    exeName
  );

  const temporaryExePath = resolve(
    workPath,
    exeName
  );

  const configFilePath = resolve(
    workPath,
    `sea-config-${target}.json`
  );

  const blobFilePath = resolve(
    workPath,
    `${configName}-${target}.blob`
  );

  // Write the SEA configuration.
  await writeFile(
    configFilePath,
    JSON.stringify(
      {
        main,
        output: blobFilePath,

        disableExperimentalSEAWarning: true,

        useCodeCache: options.useCodeCache,
        useSnapshot: options.useSnapshot,

        assets
      },
      null,
      2
    )
  );

  // Resolve the Node.js executable.
  const nodePath = await resolveNodeExecutable(
    target,
    options.cachePath
  );

  // Always operate on a copy of Node.js.
  await copyFile(
    nodePath,
    temporaryExePath
  );

  await chmod(
    temporaryExePath,
    0o755
  );

  // Remove the original macOS signature before
  // modifying the executable.
  if (isMac && platform === 'darwin') {
    await removeMacSignature(
      temporaryExePath
    );
  }

  // Generate the blob using the exact Node.js runtime
  // that is executing sea-plugin.
  await execFilePromise(
    execPath,
    [
      '--experimental-sea-config',
      configFilePath
    ],
    {
      cwd: outputPath
    }
  );

  const blobBuffer = await readFile(
    blobFilePath
  );

  // Inject the SEA blob.
  await inject(
    temporaryExePath,
    'NODE_SEA_BLOB',
    blobBuffer,
    {
      sentinelFuse: SEA_FUSE,

      overwrite: true,

      ...(isMac && {
        machoSegmentName: 'NODE_SEA'
      })
    }
  );

  // macOS executables must be signed after injection.
  if (isMac) {
    if (platform === 'darwin') {
      await signMacExecutable(
        temporaryExePath
      );
    } else {
      console.warn(
        `[sea-plugin] ${exeName} requires macOS ` +
        'code signing before distribution.'
      );
    }
  }

  // Move the completed executable into its
  // final output location.
  await rename(
    temporaryExePath,
    exeFilePath
  );

  console.log(
    `[sea-plugin] Generated ${exeFilePath}`
  );

  return exeFilePath;
}

/**
 * Generate SEA executables from an existing JavaScript bundle.
 *
 * @param {SeaBuildOptions} buildOptions
 *
 * @returns {Promise<string[]>}
 *   Paths to the generated executables.
 */
export async function buildSea(buildOptions) {
  if (!buildOptions?.input) {
    throw new Error(
      'The input JavaScript bundle is required.'
    );
  }

  const input = resolve(
    buildOptions.input
  );

  const outputPath = dirname(input);

  const options = normalizeOptions(
    buildOptions,
    outputPath
  );

  const configName =
    options.name || parse(input).name;

  if (
    configName === '.' ||
    configName === '..' ||
    /[\\/]/.test(configName) ||
    basename(configName) !== configName
  ) {
    throw new Error(
      `Invalid SEA executable name: ${configName}`
    );
  }

  const workPath = await mkdtemp(
    join(outputPath, '.sea-')
  );

  const executables = [];

  console.log(
    `[sea-plugin] Node.js version: ${versions.node}`
  );

  console.log(
    `[sea-plugin] Native platform: ${getNativePlatform()}`
  );

  console.log(
    `[sea-plugin] Targets: ${options.os.join(', ')}`
  );

  console.log(
    `[sea-plugin] Obfuscation: ${Boolean(options.obfuscate)}`
  );

  console.log(
    `[sea-plugin] Bytecode: ${options.bytecode}`
  );

  try {
    let main = input;

    /** @type {Record<string, string>} */
    let internalAssets = {};

    // Obfuscate once, regardless of the number
    // of target platforms.
    if (options.obfuscate) {
      main = await obfuscate({
        input,

        output: join(
          workPath,
          'obfuscated.cjs'
        ),

        options: typeof options.obfuscate === 'object'
          ? options.obfuscate
          : {}
      });
    }

    // Generate native bytecode if requested.
    if (options.bytecode) {
      const bytecode = await generateBytecode({
        input: main,
        outputPath: workPath
      });

      main = bytecode.main;
      internalAssets = bytecode.assets;
    }

    // Generate an executable for every target.
    for (const target of options.os) {
      const assetsManifest =
        await generateAssetsManifest(
          outputPath,
          options.assets,
          target
        );

      if (
        options.bytecode &&
        Object.hasOwn(
          assetsManifest,
          BYTECODE_ASSET
        )
      ) {
        throw new Error(
          `Reserved SEA asset name: ${BYTECODE_ASSET}`
        );
      }

      const executable = await generateExecutable({
        target,
        main,
        configName,
        outputPath,
        workPath,
        options,

        assets: {
          ...assetsManifest,
          ...internalAssets
        }
      });

      executables.push(executable);
    }

    return executables;
  } finally {
    // Remove temporary JavaScript, bytecode, blobs
    // and configuration files.
    await rm(workPath, {
      recursive: true,
      force: true
    });
  }
}