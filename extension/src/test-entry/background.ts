/**
 * 测试专用构建入口：暴露 background 的 step()，避免测试访问打包后局部变量。
 * 该文件仅用于 Playwright 单测，不会被加载到真实扩展中。
 */
import { step } from '../background/index';

(globalThis as unknown as { __xhsStep: () => Promise<void> }).__xhsStep = step;
