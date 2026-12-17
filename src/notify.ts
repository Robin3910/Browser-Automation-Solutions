/**
 * 纯逻辑：企业微信机器人推送内容与去重（无 chrome / 无 Node 依赖，便于单测）。
 *
 * 企业微信群机器人 webhook 只接受 text / markdown 等消息体：
 *   POST <webhook>  {"msgtype":"markdown","markdown":{"content":"..."}}
 * 详见 https://developer.work.weixin.qq.com/document/path/91770
 */

export interface NotifyConfig {
  enabled: boolean;
  webhookUrl: string;
  onFinished: boolean;
  onPaused: boolean;
}

/** 一次运行中值得推送的事件 */
export interface NotifyEvent {
  /** 运行 id，用于同一运行内去重 */
  runId: string;
  /** 任务类型：互动任务 / 线索挖掘 */
  taskLabel: string;
  /** 最终状态 */
  status: 'finished' | 'stopped' | 'paused' | 'error';
  /** 暂停/结束原因 */
  reason?: string;
  /** 统计摘要（已格式化的"键：值 · 键：值"或对象） */
  stats?: Record<string, number | string | undefined>;
  accountLabel?: string;
}

const STATUS_META: Record<NotifyEvent['status'], { icon: string; color: string; label: string }> = {
  finished: { icon: '✅', color: 'info', label: '任务完成' },
  stopped: { icon: '⏹', color: 'comment', label: '任务已停止' },
  paused: { icon: '⚠️', color: 'warning', label: '任务暂停（卡住）' },
  error: { icon: '❌', color: 'warning', label: '任务异常' },
};

/** 是否应该推送：开关、webhook、事件类型都要满足 */
export function shouldNotify(config: NotifyConfig | null | undefined, event: Pick<NotifyEvent, 'status'>): boolean {
  if (!config?.enabled || !config.webhookUrl) return false;
  if (event.status === 'paused' || event.status === 'error') return config.onPaused;
  return config.onFinished;
}

function fmtStats(stats: NotifyEvent['stats']): string {
  if (!stats) return '';
  return Object.entries(stats)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ');
}

/** 构造企业微信 markdown 消息体 */
export function buildWecomPayload(event: NotifyEvent): { msgtype: 'markdown'; markdown: { content: string } } {
  const meta = STATUS_META[event.status];
  const time = new Date().toLocaleString('zh-CN', { hour12: false });
  const lines = [
    `## ${meta.icon} ${meta.label}`,
    `> 任务：<font color="${meta.color}">${event.taskLabel}</font>`,
  ];
  if (event.accountLabel) lines.push(`> 账号：${event.accountLabel}`);
  if (event.reason) lines.push(`> 原因：<font color="warning">${event.reason}</font>`);
  const stats = fmtStats(event.stats);
  if (stats) lines.push(`> 统计：${stats}`);
  lines.push(`> 时间：${time}`);
  return { msgtype: 'markdown', markdown: { content: lines.join('\n') } };
}

const NOTIFIED_KEY = 'notifySent';

/**
 * 同一运行同一状态同一原因只推送一次（记录形如 "<runId>:<status>:<原因摘要>"）。
 * 返回新的已推送列表（保留最近 50 条），调用方负责持久化。
 */
export function markNotified(
  sent: string[] | undefined,
  event: Pick<NotifyEvent, 'runId' | 'status' | 'reason'>,
): { key: string; sent: string[]; duplicate: boolean } {
  const key = `${event.runId}:${event.status}:${(event.reason ?? '').slice(0, 40)}`;
  const list = Array.isArray(sent) ? sent : [];
  if (list.includes(key)) return { key, sent: list, duplicate: true };
  return { key, sent: [...list, key].slice(-50), duplicate: false };
}

export { NOTIFIED_KEY };
