/**
 * Get the platform identifier for the current Node.js runtime.
 *
 * @returns {string}
 */
export function getNativePlatform(): string;
/**
 * Normalize and validate SEA options.
 *
 * @param {SeaOptions} [options]
 * @param {string} [outputPath]
 */
export function normalizeOptions(
  options?: SeaOptions,
  outputPath?: string,
): {
  name: string | undefined;
  os: string[];
  cachePath: string;
  assets: import('./assets-manifest.js').AssetOption;
  obfuscate:
    | boolean
    | import('javascript-obfuscator/typings/src/types/options/TInputOptions.js').TInputOptions;
  bytecode: boolean;
  useCodeCache: boolean;
  useSnapshot: boolean;
};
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
export const SUPPORTED_PLATFORMS: readonly string[];
export type AssetOption = import('./assets-manifest.js').AssetOption;
/**
 * Common options for SEA executable generation.
 */
export type SeaOptions = {
  /**
   * Name prefix for output executables.
   */
  name?: string | undefined;
  /**
   * Target platforms. Defaults to the current platform.
   */
  os?: string | string[] | undefined;
  /**
   * Custom Node.js executable cache directory.
   */
  cachePath?: string | undefined;
  /**
   * Assets to embed in the executable.
   */
  assets?: import('./assets-manifest.js').AssetOption | undefined;
  /**
   * Enable JavaScript obfuscation using default settings,
   * or provide an object to override the default settings.
   * Defaults to false.
   */
  obfuscate?:
    | boolean
    | import('javascript-obfuscator/typings/src/types/options/TInputOptions.js').TInputOptions
    | undefined;
  /**
   * Convert JavaScript to V8 bytecode using Bytenode.
   */
  bytecode?: boolean | undefined;
  /**
   * Enable Node.js SEA code caching.
   */
  useCodeCache?: boolean | undefined;
  /**
   * Enable Node.js SEA startup snapshots.
   */
  useSnapshot?: boolean | undefined;
};
/**
 * Options for the direct SEA generation API.
 */
export type SeaBuildOptions = SeaOptions & {
  input: string;
};
