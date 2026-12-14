/**
 * 扩展构建脚本：esbuild 将共享模块 + 各入口打包为三个 IIFE bundle。
 * 输出 dist-extension/ 可直接通过 Chrome「加载已解压的扩展」安装。
 */
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'dist-extension');
const testDir = path.join(root, 'dist-extension-test');
const src = (p) => path.join(root, 'extension', 'src', p);
const pub = (p) => path.join(root, 'extension', 'public', p);

fs.rmSync(outDir, { recursive: true, force: true });
fs.rmSync(testDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(testDir, { recursive: true });

const common = {
  bundle: true,
  format: 'iife',
  target: 'chrome114',
  platform: 'browser',
  sourcemap: true,
  logLevel: 'info',
  // src/config.ts / src/utils.ts 中的 Node 内置依赖只在不被调用的 CLI 分支使用
  external: ['node:fs', 'node:path', 'node:crypto', 'fs', 'path', 'crypto'],
};

await Promise.all([
  esbuild.build({ ...common, entryPoints: [src('content/index.ts')], outfile: path.join(outDir, 'content.js') }),
  esbuild.build({ ...common, entryPoints: [src('background/index.ts')], outfile: path.join(outDir, 'background.js'), globalName: 'xhsExtBackground' }),
  esbuild.build({ ...common, entryPoints: [src('panel/index.ts')], outfile: path.join(outDir, 'panel.js') }),
  esbuild.build({
    ...common,
    entryPoints: [src('test-entry/dom.ts')],
    outfile: path.join(testDir, 'dom.js'),
    globalName: 'xhsExtTest',
  }),
  esbuild.build({
    ...common,
    entryPoints: [src('test-entry/background.ts')],
    outfile: path.join(testDir, 'background.js'),
    globalName: 'xhsExtBackground',
  }),
]);

// 静态文件
fs.copyFileSync(pub('manifest.json'), path.join(outDir, 'manifest.json'));
fs.copyFileSync(pub('panel.html'), path.join(outDir, 'panel.html'));

console.log(`\n扩展构建完成: ${outDir}`);
console.log('Chrome 中打开 chrome://extensions → 开发者模式 → 加载已解压的扩展 → 选择该目录');
console.log(`测试入口: ${testDir}`);
