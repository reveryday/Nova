# Nova

Nova is a minimal local diary app with a star-map view. Entries are stored in the app/browser local storage, can be imported/exported as JSON, and can be connected manually on the star map.

## Features

- Star map for diary entries, with default date-order links and optional manual links.
- Diary reading and inline editing view.
- Light and dark modes.
- Weather-based star colors.
- Local JSON import/export.
- Windows desktop packaging via Tauri.

## Development

Install dependencies:

```bash
npm install
```

Run the web development server:

```bash
npm run dev
```

Open `http://127.0.0.1:5173/`.

Build the web app:

```bash
npm run build
```

Run the desktop app in development mode:

```bash
npm run tauri:dev
```

## Windows Installer

Create a Windows installer:

```bash
npm run dist
```

The NSIS installer is written under:

```text
src-tauri/target/release/bundle/nsis/
```

This build is unsigned, so Windows may show an “Unknown publisher” warning. That is expected unless a code-signing certificate is configured. Tauri uses the system WebView2 runtime on Windows, which keeps the installer much smaller than Electron.

## Data

Nova stores diary data locally in `localStorage` under `nova_diaries`. Use the in-app export action to create a JSON backup before reinstalling, moving machines, or clearing browser/app data.

## Project Structure

- `index.html` - app shell.
- `style.css` - visual design and responsive layout.
- `app.js` - diary, star map, import/export, and interaction logic.
- `assets/` - logo and visual assets.
- `src-tauri/` - Tauri desktop shell and Windows bundling configuration.
- `dist/` - Vite build output.
- `src-tauri/target/release/bundle/` - generated desktop installers.

## 中文说明

Nova 是一个本地日记应用，包含“星谱”和“日记”两个主要视图。日记数据保存在本地 `localStorage`，可以通过应用内的导入/导出功能备份为 JSON。

常用命令：

```bash
npm run dev      # 启动网页预览
npm run build    # 构建网页版本
npm run tauri:dev # 启动 Tauri 桌面开发版
npm run dist     # 生成 Windows 安装包
```

Windows 安装包生成后位于 `src-tauri/target/release/bundle/nsis/`。当前安装包未签名，因此 Windows 可能提示“未知发布者”。Tauri 使用系统 WebView2，因此安装包会比 Electron 小很多。
