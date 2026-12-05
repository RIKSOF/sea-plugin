import { join, resolve } from 'node:path';
import { platform, arch } from 'node:process';

/**
 * @typedef {import('./assets-manifest.js').AssetOption} AssetOption
 */

/**
 * Common options for SEA executable generation.
 *
 * @typedef {Object} SeaOptions
 * @property {string} [name]
 *   Name prefix for output executables.
 * @property {string|string[]} [os]
 *   Target platforms. Defaults to the current platform.
 * @property {string} [cachePath]
 *   Custom Node.js executable cache directory.
 * @property {AssetOption} [assets]
 *   Assets to embed in the executable.
 * @property {boolean|import('javascript-obfuscator').ObfuscatorOptions} [obfuscate]
 *   Enable JavaScript obfuscation using default settings,
 *   or provide an object to override the default settings.
 *   Defaults to false.
 * @property {boolean} [bytecode]
 *   Convert JavaScript to V8 bytecode using Bytenode.
 * @property {boolean} [useCodeCache]
 *   Enable Node.js SEA code caching.
 * @property {boolean} [useSnapshot]
 *   Enable Node.js SEA startup snapshots.
 */

/**
 * Options for the direct SEA generation API.
 *
 * @typedef {SeaOptions & {
 *   input: string
 * }} SeaBuildOptions
 */

/**
 * Supported target platforms.
 */
export const SUPPORTED_PLATFORMS = Object.freeze([
  'win-x64',
  'win-arm64',
  'linux-x64',
  'linux-arm64',
  'darwin-x64',
  'darwin-arm64'
]);

/**
 * Get the platform identifier for the current Node.js runtime.
 *
 * @returns {string}
 */
export function getNativePlatform() {
  const os = platform === 'win32' ? 'win' : platform;

  return `${os}-${arch}`;
}

/**
 * Normalize and validate SEA options.
 *
 * @param {SeaOptions} [options]
 * @param {string} [outputPath]
 */
export function normalizeOptions(
  options = {},
  outputPath = process.cwd()
) {
  if (Object.hasOwn(options, 'nodeVersion')) {
    throw new Error(
      'The nodeVersion option is no longer supported. ' +
      'SEA generation uses the installed Node.js version.'
    );
  }

  const nativePlatform = getNativePlatform();

  const platforms = options.os === undefined
    ? [nativePlatform]
    : Array.isArray(options.os)
      ? options.os
      : [options.os];

  if (platforms.length === 0) {
    throw new Error('At least one SEA target is required.');
  }

  for (const target of platforms) {
    if (!SUPPORTED_PLATFORMS.includes(target)) {
      throw new Error(
        `Unsupported SEA target: ${target}`
      );
    }
  }

  const normalized = {
    name: options.name,

    os: [...new Set(platforms)],

    cachePath: resolve(
      options.cachePath ??
      join(outputPath, '.node_cache')
    ),

    assets: options.assets ?? {},

    obfuscate: options.obfuscate ?? false,
    bytecode: options.bytecode ?? false,

    useCodeCache: options.useCodeCache ?? false,
    useSnapshot: options.useSnapshot ?? false
  };

  const isCrossPlatform = normalized.os.some(
    target => target !== nativePlatform
  );

  if (
    isCrossPlatform &&
    (
      normalized.bytecode ||
      normalized.useCodeCache ||
      normalized.useSnapshot
    )
  ) {
    throw new Error(
      'Cross-platform SEA generation requires bytecode, ' +
      'useCodeCache and useSnapshot to be disabled.'
    );
  }

  if (
    normalized.bytecode &&
    normalized.useSnapshot
  ) {
    throw new Error(
      'Bytecode and SEA snapshots cannot be combined ' +
      'by the current implementation.'
    );
  }

  return normalized;
}