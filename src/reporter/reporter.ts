/**
 * Reporter：把一次运行结果 POST 到管理后台；失败则写入 outbox，
 * 下次运行开始时（或定时）调用 flush() 补报。
 * 幂等由后台保证（runId 为主键），所以重试是安全的。
 */
import type { RunReport } from './schema';
import type { Outbox } from './outbox';

export interface ReporterOptions {
  /** 后台地址，如 https://admin.example.com */
  endpoint: string;
  /** 上报 token（与账号绑定） */
  token: string;
  accountId: string;
  accountLabel?: string | null;
  deviceName?: string | null;
  clientVersion?: string;
  outbox: Outbox;
  timeoutMs?: number;
  /** 注入 fetch 便于测试 */
  fetchImpl?: typeof fetch;
}

export interface SubmitResult {
  ok: boolean;
  status?: number;
  body?: string;
  error?: string;
}

export class Reporter {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: ReporterOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async submit(report: RunReport): Promise<SubmitResult> {
    const result = await this.send(report);
    if (!result.ok) {
      this.options.outbox.enqueue({ id: report.runId, payload: report });
      this.options.outbox.markAttempt(report.runId, result.error ?? `HTTP ${result.status}`);
    }
    return result;
  }

  /** 补报 outbox 中到期的条目。 */
  async flush(): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;
    for (const item of this.options.outbox.pending()) {
      const result = await this.send(item.payload as RunReport);
      if (result.ok) {
        this.options.outbox.remove(item.id);
        sent += 1;
      } else {
        this.options.outbox.markAttempt(item.id, result.error ?? `HTTP ${result.status}`);
        failed += 1;
      }
    }
    return { sent, failed };
  }

  private async send(report: RunReport): Promise<SubmitResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.options.timeoutMs ?? 10_000);
    try {
      const response = await this.fetchImpl(`${this.options.endpoint.replace(/\/$/, '')}/api/v1/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.options.token}`,
        },
        body: JSON.stringify(report),
        signal: controller.signal,
      });
      const body = await response.text().catch(() => '');
      if (!response.ok) {
        return { ok: false, status: response.status, body, error: `HTTP ${response.status}: ${body.slice(0, 200)}` };
      }
      return { ok: true, status: response.status, body };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    } finally {
      clearTimeout(timer);
    }
  }
}
