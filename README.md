 # sea-plugin

<div align="center">
  <a href="https://www.riksof.com/"><img width="100" height="100" src="https://d37up8ah6d53fh.cloudfront.net/default/1.0.2-a4413db/builds/assets/common/images/navs/rs-logo-old.png" alt="RIKSOF, Inc"></a>
  <a href="https://www.s2a.io"><img width="82" height="100" src="https://d4i3gppt7py8y.cloudfront.net/default/1.0.1-c6907ac/builds/assets/common/images/navs/logo-s2a.png" alt="s2a - AI Powered Low Code Development Platform"></a>
</div>

*A Node.js SEA (Single Executable Applications) packaging library with Webpack and esbuild integrations, a standalone API, and optional JavaScript obfuscation and bytecode conversion.*

## 📖 Overview

`sea-plugin` simplifies the creation of Node.js single executable applications for Windows, macOS and Linux. It can be used as a Webpack plugin, an esbuild plugin, or directly to package an existing JavaScript bundle.

The library uses the currently running Node.js version for SEA generation. For native builds, it copies the installed Node.js executable. For cross-platform builds, it automatically downloads and caches the corresponding Node.js binaries when required.

Optional JavaScript obfuscation and Bytenode bytecode conversion provide additional source code protection. The standalone APIs also support distributed CI/CD workflows in which an application is bundled centrally and packaged on native build agents.

## ✨ Features

- **Webpack and esbuild integration** — Generate executables automatically after bundling.
- **Standalone API** — Package existing CommonJS bundles without rebuilding the application.
- **Automatic Node.js version detection** — Use the version running `sea-plugin`.
- **Native executable reuse** — Copy the installed Node.js executable for native builds without downloading it.
- **Automatic download and caching** — Download matching Node.js binaries for other target platforms as required.
- **Cross-platform builds** — Support x64 and ARM64 targets on Windows, macOS and Linux.
- **JavaScript obfuscation** — Optionally obfuscate application bundles before packaging.
- **V8 bytecode conversion** — Optionally convert application code using Bytenode on the native target platform.
- **SEA configuration** — Generate SEA configuration files, with optional code caching and snapshots.
- **Embedded assets** — Include application assets and custom metadata in the executable.
- **macOS signing** — Automatically apply an ad-hoc signature when packaging macOS executables on macOS.
- **Temporary file cleanup** — Remove intermediate SEA build files after packaging.

## 🚀 Installation

```sh
npm install --save-dev sea-plugin
```

or

```sh
yarn add --dev sea-plugin
```

Use a Node.js release supported by the package that provides the SEA preparation API. The installed Node.js runtime determines the version embedded in the generated executables. The input must be a self-contained CommonJS bundle, apart from intentionally externalized runtime dependencies.

## ⚙️ Usage

### Webpack

```javascript
import { SeaWebpackPlugin } from 'sea-plugin';
import { resolve } from 'node:path';

export default {
  target: 'node',
  entry: './src/index.js',
  output: {
    filename: 'bundle.cjs',
    path: resolve('dist')
  },
  plugins: [
    new SeaWebpackPlugin({
      name: 'my-app',
      os: ['win-x64', 'linux-x64', 'darwin-x64', 'darwin-arm64'],
      assets: {
        'assets/icon.jpg': {
          src: 'src/assets/icon_win.jpg',
          os: ['win-x64'],
          options: {
            /* Custom asset options */
          }
        },
        'assets/logo.png': {
          src: 'src/assets/logo_linux.png',
          os: ['linux-x64'],
          options: {
            /* Custom asset options */
          }
        }
      }
    })
  ]
};
```

### esbuild

```javascript
// build.mjs (run with: node build.mjs)
import { build } from 'esbuild';
import { SeaEsbuildPlugin } from 'sea-plugin';
import { resolve } from 'node:path';

await build({
  entryPoints: ['./src/index.js'],
  outfile: resolve('dist', 'bundle.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  plugins: [
    SeaEsbuildPlugin({
      name: 'my-app',
      os: ['win-x64', 'linux-x64', 'darwin-x64', 'darwin-arm64'],
      assets: {
        'assets/icon.jpg': {
          src: 'src/assets/icon.jpg',
          options: {
            /* Custom asset options */
          }
        },
        'assets/logo.png': {
          src: 'src/assets/logo.png',
          options: {
            /* Custom asset options */
          }
        }
      }
    })
  ]
});
```

Both examples generate the following executables in `dist/`:

```text
dist/
├── bundle.cjs
├── my-app-win-x64.exe
├── my-app-linux-x64
├── my-app-darwin-x64
└── my-app-darwin-arm64
```

Use a single JavaScript entry bundle. The esbuild integration requires output to be written to disk; configure `outfile` explicitly.

### Standalone API

Use `buildSea()` to package an existing JavaScript bundle without running Webpack or esbuild again.

```javascript
import { buildSea } from 'sea-plugin';

const executables = await buildSea({
  name: 'my-app',
  input: './dist/bundle.cjs',
  os: ['win-x64', 'win-arm64', 'linux-x64', 'linux-arm64',
       'darwin-x64', 'darwin-arm64']
});

console.log(executables);
```

`buildSea()` returns a `Promise<string[]>` containing the paths to the generated executables. Executables are written alongside the input bundle.

### Native builds

Omit `os` to build for the current Node.js runtime's operating system and architecture. The installed executable is reused, so no Node.js binary download is necessary.

```javascript
import { buildSea } from 'sea-plugin';

await buildSea({
  name: 'my-app',
  input: './dist/bundle.cjs'
});
```

### Obfuscation and bytecode conversion

Obfuscation and bytecode conversion are independent, opt-in features available through both bundler plugins and the standalone API.

```javascript
import { buildSea } from 'sea-plugin';

await buildSea({
  name: 'my-app',
  input: './dist/bundle.cjs',
  obfuscate: true,
  bytecode: true
});
```

Obfuscation is applied before bytecode conversion. When enabled, Bytenode bytecode is embedded as a SEA asset and loaded by a JavaScript bootstrap containing the required runtime. The application bundle itself is not embedded as plaintext by this bytecode packaging step.

- Obfuscation works with both native and cross-platform builds.
- Bytecode conversion requires native packaging using the target Node.js runtime.
- SEA code caching and snapshots also require native packaging.
- Bytecode conversion and SEA snapshots cannot be combined in the current implementation.
- Obfuscation and bytecode conversion are not encryption and do not guarantee protection against reverse engineering.

Test protected builds thoroughly, especially applications that rely on reflection, function or class names, dynamic module loading, or native dependencies.

### Standalone obfuscation API

Use `obfuscate()` independently to prepare a JavaScript bundle for later packaging.

```javascript
import { obfuscate } from 'sea-plugin';

await obfuscate({
  input: './dist/bundle.cjs',
  output: './dist/bundle.obfuscated.cjs'
});
```

The function returns a `Promise<string>` containing the output path. If `output` is omitted, the input file is overwritten.

When `buildSea({ obfuscate: true })` performs obfuscation internally, it uses a temporary file and preserves the original bundle.

## 🔧 Configuration Options

The Webpack plugin, esbuild plugin and standalone SEA API share the following options:

| Option | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | Bundle filename without extension | Name prefix for generated executables. |
| `os` | `string` or `string[]` | Current platform | Target operating systems and architectures. |
| `cachePath` | `string` | `.node_cache` in the bundle directory | Directory for downloaded Node.js binaries. |
| `assets` | `object` | `{}` | Asset definitions and custom metadata to embed. |
| `obfuscate` |	`boolean or ObfuscatorOptions` |	Enable JavaScript obfuscation. Pass `true` to use default settings or an object to override individual `javascript-obfuscator` options. *Default*: `false`. |
| `bytecode` | `boolean` | `false` | Convert the application bundle into Bytenode bytecode. Native targets only. |
| `useCodeCache` | `boolean` | `false` | Enable Node.js SEA code caching. Native targets only. |
| `useSnapshot` | `boolean` | `false` | Enable Node.js SEA startup snapshots. Native targets only; incompatible with bytecode conversion. |

The standalone `buildSea()` API additionally requires:

| Option | Type | Description |
|---|---|---|
| `input` | `string` | Path to the existing JavaScript bundle. |

The standalone `obfuscate()` API accepts `input` (required) and `output` (optional; defaults to `input`).

### Supported platforms

| Platform | x64 | ARM64 |
|---|---|---|
| Windows | `win-x64` | `win-arm64` |
| Linux | `linux-x64` | `linux-arm64` |
| macOS | `darwin-x64` | `darwin-arm64` |

### Build compatibility

| Configuration | Native build | Cross-platform build |
|---|---|---|
| Default SEA packaging | Yes | Yes |
| JavaScript obfuscation | Yes | Yes |
| Bytenode bytecode conversion | Yes | No |
| Obfuscation and bytecode conversion | Yes | No |
| SEA code caching | Yes | No |
| SEA startup snapshots | Yes | No |

Cross-platform packaging requires `bytecode`, `useCodeCache` and `useSnapshot` to be disabled. Native packaging uses the current Node.js process architecture, which may differ from the physical machine when running under emulation. Validate executables on their intended target platforms before distribution.

### Node.js version and executable selection

The `nodeVersion` option has been removed. All builds use `process.versions.node`, and the SEA preparation process uses `process.execPath`.

- **Native target:** Copy the currently installed Node.js executable.
- **Other targets:** Use a cached or downloaded Node.js executable matching the installed Node.js version and requested platform.

The installed Node.js executable is never modified directly. For reproducible releases, provision the same Node.js version on all CI/CD agents and use an appropriate JavaScript compatibility target in your bundler.

### Embedded assets

The `assets` option maps asset names to source files, optional target platform filters and custom metadata.

```javascript
assets: {
  'package.json': {
    src: 'assets/config/package.json',
    options: {
      type: 'install',
      dest: '.my-app'
    }
  },
  'icon.png': {
    src: 'assets/icon.png',
    os: ['win-x64', 'win-arm64'],
    options: {
      type: 'copy',
      dest: '.'
    }
  }
}
```

Asset definitions are also embedded as `manifest.json`, allowing the application to access custom options at runtime. Preserve the asset paths relative to the project's packaging working directory.

Access embedded assets using the `node:sea` module:

```javascript
const { getAsset, getAssetAsBlob, getRawAsset } = require('node:sea');

const manifest = JSON.parse(getAsset('manifest.json', 'utf8'));
```

Custom asset options are metadata; the consuming application must implement the corresponding installation or copying behavior where required.

## 🔄 Centralized builds and native packaging

For CI/CD pipelines producing bytecode-protected executables for multiple platforms, bundle and obfuscate the application once, then transfer the resulting JavaScript bundle and required assets to native packaging agents.

### Step 1 — Bundle and obfuscate centrally

```javascript
// build.mjs
import { build } from 'esbuild';
import { obfuscate } from 'sea-plugin';

await build({
  entryPoints: ['./src/index.js'],
  outfile: './dist/bundle.cjs',
  bundle: true,
  platform: 'node',
  format: 'cjs',
  minify: true
});

await obfuscate({ input: './dist/bundle.cjs' });
```

### Step 2 — Transfer build artifacts

Transfer `dist/bundle.cjs`, required assets, packaging scripts and packaging dependency manifests to each native agent. Install the packaging dependencies locally on each agent rather than transferring platform-specific dependency installation directories.

For Jenkins, artifacts can be transferred using `stash` and `unstash`.

### Step 3 — Package natively

```javascript
// package.mjs
import { buildSea } from 'sea-plugin';

await buildSea({
  name: 'my-app',
  input: './dist/bundle.cjs',
  obfuscate: false,
  bytecode: true
});
```

Run `node package.mjs` on each target agent. The application is already obfuscated, so obfuscation is disabled during native packaging. Bytenode conversion and SEA generation happen using the installed native Node.js runtime.

### Step 4 — Verify and publish

Test each executable on its target platform, collect the completed binaries and publish them centrally. Sign macOS release binaries as appropriate before publication.

This workflow assumes that the shared JavaScript bundle is platform-independent. Native add-ons, external dependencies, platform-specific assets and dynamically loaded modules may require additional packaging or target-specific bundling.

## 🔐 Code signing

### macOS

When packaging macOS executables on macOS, `sea-plugin` removes the original signature before SEA injection where necessary, then applies and verifies an ad-hoc signature.

macOS executables generated on Linux or Windows require a separate signing step on macOS before execution or distribution. In particular, native Apple Silicon executables require a valid code signature.

To apply an ad-hoc signature manually:

```sh
codesign --force --sign - ./dist/my-app-darwin-arm64
codesign --verify --strict --verbose=4 ./dist/my-app-darwin-arm64
```

Ad-hoc signing does not establish a verified publisher identity. For public distribution, consider Developer ID signing with the appropriate hardened runtime entitlements and Apple notarization. Signing must take place after all executable modifications.

### Windows

Windows Authenticode signing is not performed automatically. Sign generated Windows executables separately if required by your distribution or enterprise security policy.

## 🐳 Using Docker for Code Signing

The project includes Docker-based code-signing utilities in the `code-sign` directory. These are optional and separate from SEA packaging.

### 1. Build the Docker image

```sh
cd code-sign
docker build -t code-signing-docker .
```

### 2. Generate a self-signed code-signing certificate (optional)

```sh
docker run --rm \
  -v /home/john/certs:/certs \
  -it code-signing-docker \
  /app/generate_code_sign_cert.sh \
  US "RIKSOF Inc" '<password>' /certs/my_app_cert_self
```

### 3. Sign a Windows executable

```sh
docker run --rm \
  -v /home/john/certs:/certs \
  -v /home/john/project:/project \
  -it code-signing-docker \
  /app/sign_exe.sh \
  /project/dist/my-app-win-x64.exe \
  /certs/my_app_cert_self.pfx '<password>' \
  "Application Name" https://www.mydomain.com
```

### 4. Sign a macOS executable

```sh
docker run --rm \
  -v /home/john/certs:/certs \
  -v /home/john/project:/project \
  -it code-signing-docker \
  /app/sign_macos.sh \
  /project/dist/my-app-darwin-arm64 \
  /certs/my_app_cert_self_macos.pfx '<password>' \
  com.domain.my-app
```

These examples assume the existing scripts and certificate filenames in your signing setup. Verify their output using the target operating system's signature verification tools. Self-signed certificates are not automatically trusted by other machines and are not a substitute for publicly trusted signing certificates or notarization. Protect certificate credentials and avoid exposing passwords in CI logs or shell history.

## ⬆️ Migration from earlier versions

This update removes the `nodeVersion` configuration option. Existing Webpack and esbuild integrations continue to use their original public entry points.

```javascript
// Before
SeaEsbuildPlugin({
  name: 'my-app',
  nodeVersion: '23.9.0',
  os: ['win-x64', 'linux-x64']
});

// After
SeaEsbuildPlugin({
  name: 'my-app',
  os: ['win-x64', 'linux-x64']
});
```

Remove `nodeVersion` from all existing configurations; passing it now produces a configuration error. Install the desired Node.js version in the build environment instead.

Omit `os` for native builds. Obfuscation, bytecode conversion, SEA code caching and snapshots are disabled by default. Intermediate SEA configuration and blob files are now temporary and are removed after packaging.

## 📜 License

This project is licensed under the MIT License.

## 🤖 AI Assisted Development

sea-plugin was developed with the help of AI, enabling the team to complete a fully functional release in just 8 hours.

---

© 2025 RIKSOF, Inc. All rights reserved.