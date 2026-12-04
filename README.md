# Tegaki Desktop

An [Electron](https://www.electronjs.org/) wrapper that runs [tegaki.js](https://github.com/desuwa/tegaki) (the browser painting app) as a standalone desktop program.

It opens a full-window canvas, saves your drawing as a PNG through the native Save dialog, and can open PNG/JPEG files from disk. It has been developed against tegaki.js 0.9.4 and tested on Windows. The code is not Windows-specific, but macOS and Linux builds have not been tested.

## Features

- Full tegaki.js editor in its own window (all tools, layers, pen pressure)
- **Finish** saves a PNG with a native Save dialog, then returns you to the canvas
- **File menu**: Open Image (Ctrl+O) and Save as PNG (Ctrl+S)
- Scroll wheel zooms the canvas (hold Shift to scroll or pan instead)
- Quit confirmation instead of tegaki.js's browser-tab "unsaved changes" guard
- Locked-down renderer: context isolation, sandbox, no Node access in the page, content security policy, navigation blocked

Not included: replay recording (see [Replays](#replays)) and a layered project format. Tegaki has none, so layers are flattened when you save.

## Requirements

- [Node.js](https://nodejs.org/) (current LTS recommended) with npm
- The tegaki.js source folder (for example `tegaki-0.9.4`, from the [releases page](https://github.com/desuwa/tegaki/releases) or a git clone)
- An internet connection for the first `npm install` (it downloads Electron)

Ruby is **not** needed. The build step in `scripts/sync.js` reproduces the steps of the Rakefile in Node.

## Folder layout

This `desktop/` folder must sit next to or inside the tegaki source folder:

```
tegaki-0.9.4/            <- tegaki source (js/, css/, lib/, Rakefile ...)
  desktop/               <- this project
```

Placing `desktop/` in the same parent folder as `tegaki-*` also works. If your source folder has another name or location, set `TEGAKI_SRC` (see [Troubleshooting](#troubleshooting)).

## Quick start

```
cd desktop
npm install --save-dev electron electron-builder
npm start
```

`npm start` first runs `npm run sync` (builds `tegaki.js` from the source and copies it and the CSS into `renderer/`), then launches the app.

## Building an executable

```
npm run dist
```

Output goes to `dist/`:

| OS      | Result                                                    |
|---------|-----------------------------------------------------------|
| Windows | `Tegaki-<version>-portable.exe`, a single file, no install |
| macOS   | a `.dmg`                                                  |
| Linux   | an `AppImage`                                             |

Build for the OS you are running on. electron-builder generally cannot cross-compile these targets without extra setup.

The first build downloads build tools and takes a few minutes. The portable exe is roughly 70-100 MB because it bundles Electron, and it unpacks itself on every launch, so it starts a little slower than an installed app.

Close any running copy of the app before building, or the build may fail to overwrite it.

### Windows installer instead of a portable exe

In `package.json`, change the Windows target:

```json
"win": { "target": ["nsis"] }
```

### Custom icon

Put an `icon.ico` (256x256) for Windows, `icon.icns` for macOS or `icon.png` (512x512) for Linux in a `build/` folder inside `desktop/`. electron-builder picks it up automatically.

## Making changes

| What you want to change | Edit this |
|---|---|
| tegaki.js itself (tools, UI, behavior) | `js/` and `css/` in the **tegaki source folder** |
| UI text | `js/strings/en.js` in the source folder |
| Window, menus, file dialogs | `main.js` |
| Bridge between page and system | `preload.js` |
| Startup options, save/open logic, zoom | `renderer/app.js` |
| Page shell and security policy | `renderer/index.html` |

**Do not edit `renderer/tegaki.js` or `renderer/tegaki.css`.** They are generated copies and are overwritten on every `npm start` and `npm run dist`.

Run `npm start` to test a change in a normal window before running `npm run dist`.

### Sync options

`scripts/sync.js` accepts the same options as the Rakefile, as environment variables:

- `TEGAKI_LANG=xx` uses `js/strings/xx.js` instead of `en.js`
- `TEGAKI_NO_REPLAY=1` builds without replay support
- `TEGAKI_SRC=<path>` points to the tegaki source folder

PowerShell example: `$env:TEGAKI_LANG="xx"; npm start`
bash example: `TEGAKI_LANG=xx npm start`

A new `.js` file added to `js/` is included automatically. A new tool file in `js/tools/` must also be added to the tool list in `scripts/sync.js`, mirroring the Rakefile.

### Replays

Tegaki can record drawings as replays (`.tgkr`). This wrapper has it off. To turn it on, add `saveReplay: true` to `Tegaki.open({...})` in `renderer/app.js`, then save `Tegaki.replayRecorder.toBlob()` yourself, for example through a new IPC handler like `save-image` in `main.js`.

## Project structure

```
desktop/
  main.js            Electron main process: window, menu, file dialogs
  preload.js         exposes a small, safe API (window.desktop) to the page
  package.json       scripts and electron-builder config
  scripts/sync.js    builds tegaki.js and copies assets into renderer/
  renderer/
    index.html       page shell with a content security policy
    app.js           starts Tegaki, handles save/open/zoom
    tegaki.js        generated, do not edit
    tegaki.css       generated, do not edit
```

## Troubleshooting

**`'electron' is not recognized as an internal or external command`**
Electron is not installed. Run `npm install --save-dev electron electron-builder` in the `desktop/` folder.

**`Could not find the tegaki source folder`**
`desktop/` is not next to or inside the source folder. Move it, or set `TEGAKI_SRC` to the source folder path:
- PowerShell: `$env:TEGAKI_SRC="C:\path\to\tegaki-0.9.4"; npm start`
- bash: `TEGAKI_SRC=/path/to/tegaki-0.9.4 npm start`

**`Cannot create symbolic link` or a `winCodeSign` error during `npm run dist` (Windows)**
A known electron-builder issue. Turn on Developer Mode (Settings, Privacy & security, For developers), or run the terminal as administrator, then build again.

**Windows SmartScreen warns about the exe**
Expected for an unsigned app you built yourself. Code signing is outside the scope of this project.

**The window will not close**
tegaki.js registers a browser-tab `beforeunload` guard. `main.js` answers it with a Quit/Cancel prompt via the `will-prevent-unload` event. If you change window handling, keep that handler, otherwise closing silently does nothing.

**Pen pressure does not work**
Pressure comes from the Chromium pointer events inside Electron. Check that your tablet driver is installed and that Windows Ink is enabled for it.

## License

tegaki.js is MIT licensed (see `LICENSE` in the source folder). It includes UZIP (`lib/UZIP/LICENSE`) and icon fonts from Font Awesome and Entypo (`fonts/LICENSE.txt`). Keep those license files with any build you distribute. This wrapper is provided under the same MIT license.
