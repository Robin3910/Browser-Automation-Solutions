/**
 * 数据上报的固定参数：后台地址与共享上报 token 写死，用户无需配置。
 * 账号维度由 reporting.accountId 决定，后台按账号区分数据。
 */
export const REPORT_ENDPOINT = 'http://43.134.65.106:3130';

/** 共享上报 token（服务端不绑定账号，可上报任意账号的数据） */
export const REPORT_AGENT_TOKEN = 'AyvoCTimfi3B8b1Ta5V7C3fLGF3qn913Wh8hCjiEQVI';

/** 默认账号（首次安装时） */
export const DEFAULT_ACCOUNT_ID = 'acc-01';
export const DEFAULT_ACCOUNT_LABEL = 'GTC1号';
