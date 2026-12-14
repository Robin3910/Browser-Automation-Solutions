import type { AuditStore } from './db';
import type { AppConfig } from './config';
import type { AppEvent, PageState, RunState } from './types';
import { sleepAbortable } from './utils';

export type StateEvent = { type: 'state'; state: RunState; reason?: string };

export function isStateEvent(event: AppEvent | StateEvent): event is StateEvent {
  return (!('at' in event)) && event.type === 'state';
}

/**
 * 运行时控制：暂停 / 停止 / 事件订阅。
 * 停止后不再执行排队动作；进程终止不会自动恢复（方案第 7 节）。
 */
export class RuntimeController {
  private state: RunState = 'idle';
  private pauseReason: string | null = null;
  private listeners = new Set<(event: AppEvent | StateEvent) => void>();
  private pauseResolvers: Array<() => void> = [];
  private abortController = new AbortController();

  get currentState(): RunState {
    return this.state;
  }

  get reason(): string | null {
    return this.pauseReason;
  }

  get signal(): AbortSignal {
    return this.abortController.signal;
  }

  setState(state: RunState, reason?: string): void {
    this.state = state;
    this.pauseReason = reason ?? null;
    this.emit({ type: 'state', state, reason });
  }

  /** 进入暂停并等待恢复；verify 回调在恢复后重新检查页面状态 */
  async pause(reason: string): Promise<void> {
    if (this.state === 'stopping' || this.state === 'stopped') return;
    this.setState('paused', reason);
    await new Promise<void>((resolve) => this.pauseResolvers.push(resolve));
  }

  resume(): void {
    if (this.state !== 'paused') return;
    const resolvers = this.pauseResolvers.splice(0);
    this.setState('running');
    for (const r of resolvers) r();
  }

  stop(): void {
    this.setState('stopping');
    this.abortController.abort();
    const resolvers = this.pauseResolvers.splice(0);
    for (const r of resolvers) r();
  }

  reset(): void {
    this.abortController = new AbortController();
    this.pauseReason = null;
    this.state = 'idle';
  }

  /** 可中断的 sleep：停止时抛错，暂停时等待恢复 */
  async sleep(ms: number): Promise<void> {
    await sleepAbortable(ms, this.abortController.signal);
  }

  throwIfStopped(): void {
    if (this.state === 'stopping' || this.state === 'stopped') {
      throw new StopSignal();
    }
  }

  onEvent(listener: (event: AppEvent | { type: 'state'; state: RunState; reason?: string }) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: AppEvent | StateEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}

export class StopSignal extends Error {
  constructor() {
    super('任务已停止');
    this.name = 'StopSignal';
  }
}

/** 页面状态断言：验证/登录页立即暂停（人工处理后可恢复） */
export async function handlePageState(
  state: PageState,
  runtime: RuntimeController,
  log: (type: string, message: string) => void,
): Promise<void> {
  if (state === 'captcha') {
    log('pause', '出现验证/访问受限页面，任务暂停，请在浏览器中人工处理后点击恢复');
    await runtime.pause('需要人工完成安全验证');
  } else if (state === 'login') {
    log('pause', '登录态失效，任务暂停，请在浏览器中手动登录后点击恢复');
    await runtime.pause('需要人工登录');
  }
}
