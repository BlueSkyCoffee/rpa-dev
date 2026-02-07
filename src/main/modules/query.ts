import axios from "axios";
import { app } from "electron";
import { join } from "path";
import * as fs from "fs";
import { Agent as HttpsAgent } from "https";
import log from "./logger";
import { dbOps } from "./db";
import {
  type QueryResult,
  type AccountInfo,
  type ApiStatusResponse,
  type EnvListItem,
  type EnvDetailItem,
  type EnvRow,
  type EnvActionResult,
  type EnvBatchResult,
} from "../types/query";

const COOKIE_FILE = join(app.getPath("userData"), "session_cookie.json");
const DEFAULT_COOKIE =
  "x-hng=lang=zh-CN&domain=192.168.0.210; session=.eJyrVsosjk9Myc3MU7IqKSpN1VHKyU9PT02JRwiUFqcWxWemKFkZQth5ibmpSlZKEE21APlRFqo.aXLaxQ.rIjI9Ksxn_cq-RIW6CwVBFCsFhs";

function getCookie(): string {
  try {
    if (fs.existsSync(COOKIE_FILE)) {
      const data = JSON.parse(fs.readFileSync(COOKIE_FILE, "utf-8")) as {
        cookie?: string;
      };
      if (data && data.cookie) {
        return data.cookie;
      }
    }
  } catch (e) {
    log.error("读取 Cookie 文件失败", e);
  }
  return DEFAULT_COOKIE;
}

function saveCookie(cookie: string): void {
  try {
    fs.writeFileSync(COOKIE_FILE, JSON.stringify({ cookie }), "utf-8");
    log.info("Cookie 已更新并持久化保存");
  } catch (e) {
    log.error("保存 Cookie 失败", e);
  }
}

/**
 * 解析 host:port:user:pass 格式的字符串
 * @param info 原始字符串，例如 "1.1.1.1:80:user:pass"
 * @returns 包含 host, port, user, pass 的对象
 */
function parseAccountInfo(info: string): AccountInfo {
  // 如果字符串为空，返回空对象
  if (!info) return { host: "", port: "", user: "", pass: "" };
  // 使用冒号分割字符串
  const parts = info.split(":");
  // 返回解析后的字段，缺失部分默认为空字符串
  return {
    host: parts[0] || "",
    port: parts[1] || "",
    user: parts[2] || "",
    pass: parts[3] || "",
  };
}

async function loginAndRetry(ip: string): Promise<QueryResult> {
  log.info("Session 失效，正在尝试重新登录...");
  try {
    const loginUrl = "http://192.168.0.210:5000/login";
    const params = new URLSearchParams();
    params.append("username", "admin");
    params.append("password", "mm100488");

    const response = await axios.post(loginUrl, params, {
      headers: {
        accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
        "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
        "cache-control": "no-cache",
        "content-type": "application/x-www-form-urlencoded",
        pragma: "no-cache",
        "upgrade-insecure-requests": "1",
        cookie: "x-hng=lang=zh-CN&domain=192.168.0.210",
        Referer: loginUrl,
      },
      httpsAgent: new HttpsAgent({ rejectUnauthorized: false }),
      maxRedirects: 0, // 禁止自动重定向，以便获取 Set-Cookie
      validateStatus: (status) => status >= 200 && status < 400, // 允许 302 等状态码
    });

    // 提取 Set-Cookie
    const setCookie = response.headers["set-cookie"];
    if (setCookie && Array.isArray(setCookie)) {
      // 简单拼接所有 cookie
      const newCookie = setCookie
        .map((cookie) => cookie.split(";")[0])
        .join("; ");
      // 加上默认的 x-hng cookie 如果不在其中
      const finalCookie = newCookie.includes("x-hng")
        ? newCookie
        : `x-hng=lang=zh-CN&domain=192.168.0.210; ${newCookie}`;

      saveCookie(finalCookie);
      log.info("登录成功，Cookie 已更新，正在重试查询...");

      // 递归重试查询，注意防止死循环，这里只重试一次
      // 但 queryIpInfo 已经是导出的函数，直接调用即可
      // 为了避免无限递归，我们需要传递一个标志位，但为了保持签名不变，
      // 我们在 queryIpInfo 内部处理
      return await _queryIpInfoInternal(ip, true);
    } else {
      throw new Error("登录响应未包含 Set-Cookie");
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    log.error("自动登录失败:", message);
    return {
      query_ip: ip,
      success: false,
      error: `Session 失效且自动登录失败: ${message}`,
    };
  }
}

async function _queryIpInfoInternal(
  ip: string,
  isRetry = false,
): Promise<QueryResult> {
  try {
    log.info(`正在查询 IP: ${ip} (重试: ${isRetry})`);
    const boundary = "----WebKitFormBoundaryBa67XAgUpr2KBzYu";
    const dataString = `--${boundary}\r\nContent-Disposition: form-data; name="ip"\r\n\r\n${ip}\r\n--${boundary}--\r\n`;

    const currentCookie = getCookie();

    const response = await axios.post(
      "http://192.168.0.210:5000/query",
      dataString,
      {
        headers: {
          Accept: "*/*",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          Cookie: currentCookie,
          Origin: "http://192.168.0.210:5000",
          Pragma: "no-cache",
          Referer: "http://192.168.0.210:5000/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
        },
        httpsAgent: new HttpsAgent({ rejectUnauthorized: false }),
      },
    );

    const data = response.data;
    // 检查是否是登录页面
    if (
      typeof data === "string" &&
      data.includes("<title>IP查询系统 - 登录</title>")
    ) {
      if (!isRetry) {
        return await loginAndRetry(ip);
      } else {
        return {
          query_ip: ip,
          success: false,
          error: "自动登录后依然返回登录页面",
        };
      }
    }

    log.info(
      `IP ${ip} 查询响应内容:`,
      typeof data === "string" && data.length > 100
        ? data.substring(0, 100) + "..."
        : data,
    );

    let accountRaw = "";
    let bridgeRaw = "";

    const apMatch = data.match(/🔑 账密查询结果：\s*([^\s<]+)/);
    if (apMatch) accountRaw = apMatch[1];

    const bridgeMatch = data.match(/🌉 上桥查询结果：\s*([^\s<]+)/);
    if (bridgeMatch) bridgeRaw = bridgeMatch[1];

    const account = parseAccountInfo(accountRaw);
    const bridge = parseAccountInfo(bridgeRaw);

    const result = {
      query_ip: ip,
      account_host: account.host,
      account_port: account.port,
      account_user: account.user,
      account_pass: account.pass,
      bridge_host: bridge.host,
      bridge_port: bridge.port,
      bridge_user: bridge.user,
      bridge_pass: bridge.pass,
    };

    dbOps.saveResult(result);
    return { ...result, success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    log.error(`正在查询 IP ${ip} 失败:`, message);
    return { query_ip: ip, success: false, error: message };
  }
}

export async function queryIpInfo(ip: string): Promise<QueryResult> {
  return _queryIpInfoInternal(ip);
}

/**
 * 从服务器端获取完整的历史日志记录
 * @returns 服务器返回的日志数据
 */
export async function queryServerLogs(): Promise<string> {
  try {
    // 记录请求日志
    log.info("正在查询服务器历史记录...");
    // 向日志接口发送 GET 请求
    const response = await axios.get("http://192.168.0.210:5000/user/logs", {
      headers: {
        Accept: "*/*",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        Cookie:
          "x-hng=lang=zh-CN&domain=192.168.0.210; session=.eJyrVsosjk9Myc3MU7IqKSpN1VHKyU9PT02JRwiUFqcWxWemKFkZQth5ibmpSlZKEE21APlRFqo.aXLaxQ.rIjI9Ksxn_cq-RIW6CwVBFCsFhs",
        Pragma: "no-cache",
        Referer: "http://192.168.0.210:5000/",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
      },
      httpsAgent: new HttpsAgent({ rejectUnauthorized: false }),
    });

    // 记录获取成功日志
    log.info("服务器历史记录获取成功");
    // 直接返回响应数据（通常是 HTML 列表）
    return response.data;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    log.error("查询服务器历史记录失败:", message);
    throw error;
  }
}

/**
 * 批量执行多个 IP 的查询任务
 * @param ips 待查询的 IP 数组
 * @returns 包含所有查询结果的数组
 */
export async function batchQueryIps(ips: string[]): Promise<QueryResult[]> {
  // 用于存储所有查询结果的数组
  const results: QueryResult[] = [];
  // 遍历 IP 数组进行串行查询
  for (const ip of ips) {
    // 排除空字符串或纯空格
    if (ip.trim()) {
      // 执行单个 IP 查询
      const res = await queryIpInfo(ip.trim());
      // 存入结果列表
      results.push(res);
    }
  }
  // 返回最终结果列表
  return results;
}

const buildApiBaseUrl = (port: string): string => {
  return `http://localhost:${port}`;
};

const parseApiStatus = (
  data: ApiStatusResponse,
): { ok: boolean; msg: string } => {
  if (data && data.code === 0) {
    return { ok: true, msg: data.msg ?? "success" };
  }
  return { ok: false, msg: data?.msg ?? "接口不可用" };
};

const chunkArray = <T>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

export async function checkEnvApiStatus(
  port: string,
): Promise<{ ok: boolean; msg: string }> {
  try {
    if (!port) {
      return { ok: false, msg: "端口不能为空" };
    }
    const url = `${buildApiBaseUrl(port)}/status`;
    const response = await axios.get(url, { timeout: 5000 });
    return parseApiStatus(response.data as ApiStatusResponse);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, msg: message };
  }
}

export async function fetchEnvironmentList(port: string): Promise<EnvRow[]> {
  const status = await checkEnvApiStatus(port);
  if (!status.ok) {
    throw new Error(status.msg);
  }

  const baseUrl = buildApiBaseUrl(port);
  const listResponse = await axios.post(
    `${baseUrl}/api/v2/userapi/user/shopseriallist`,
    {
      groupId: "",
      accountName: "",
    },
  );
  const listData = listResponse.data as {
    code?: number;
    msg?: string;
    data?: { list?: EnvListItem[] };
  };
  if (!listData || listData.code !== 0) {
    throw new Error(listData?.msg ?? "环境列表获取失败");
  }
  const list = listData.data?.list ?? [];
  const shopIds = list
    .map((item) => item.shopId)
    .filter((id): id is string => Boolean(id));
  const detailMap = new Map<string, EnvDetailItem>();
  const idChunks = chunkArray(shopIds, 10);

  for (const chunk of idChunks) {
    const detailResponse = await axios.post(
      `${baseUrl}/api/v2/userapi/user/shopdetaillist`,
      {
        browserid: chunk,
      },
    );
    const detailData = detailResponse.data as {
      code?: number;
      msg?: string;
      data?: { browser?: EnvDetailItem[] };
    };
    if (!detailData || detailData.code !== 0) {
      throw new Error(detailData?.msg ?? "环境详情获取失败");
    }
    const browsers = detailData.data?.browser ?? [];
    for (const browser of browsers) {
      if (browser.browserid) {
        detailMap.set(browser.browserid, browser);
      }
    }
  }

  return list.map((item) => {
    const shopId = item.shopId ?? "";
    const detail = shopId ? detailMap.get(shopId) : undefined;
    const labels =
      detail?.label
        ?.map((label) => label?.name)
        .filter((name) => Boolean(name))
        .join(",") ?? "";
    return {
      shopId,
      serial: item.serial ?? null,
      name: item.accountName ?? detail?.name ?? "",
      notes: detail?.notes ?? "",
      groupName: detail?.accounts?.groupName ?? "",
      labels,
    };
  });
}

export async function startEnvironment(
  port: string,
  accountId: string,
  headless?: boolean,
): Promise<EnvActionResult> {
  const baseUrl = buildApiBaseUrl(port);
  const params: Record<string, unknown> = { account_id: accountId };
  if (headless !== undefined) {
    params.headless = headless ? 1 : 0;
  }
  const response = await axios.get(`${baseUrl}/api/v2/browser/start`, {
    params,
  });
  const data = response.data as {
    code?: number;
    msg?: string;
    data?: {
      debuggingPort?: string;
      webdriver?: string;
      ws?: { selenium?: string; puppeteer?: string };
    };
  };
  const code = data.code ?? -1;
  const msg = data.msg ?? "";
  if (code !== 0) {
    return {
      accountId,
      code,
      msg,
    };
  }
  return {
    accountId,
    code,
    msg,
    debuggingPort: data.data?.debuggingPort,
    webdriver: data.data?.webdriver,
    selenium: data.data?.ws?.selenium,
    puppeteer: data.data?.ws?.puppeteer,
  };
}

export async function startEnvironments(
  port: string,
  accountIds: string[],
  headless?: boolean,
): Promise<EnvBatchResult> {
  const results: EnvActionResult[] = [];
  for (const id of accountIds) {
    if (!id) continue;
    try {
      const res = await startEnvironment(port, id, headless);
      results.push(res);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      results.push({
        accountId: id,
        code: -1,
        msg: message,
      });
    }
  }
  return { results };
}

export async function stopEnvironment(
  port: string,
  accountId: string,
): Promise<EnvActionResult> {
  const baseUrl = buildApiBaseUrl(port);
  const response = await axios.get(`${baseUrl}/api/v2/browser/stop`, {
    params: { account_id: accountId },
  });
  const data = response.data as { code?: number; msg?: string };
  const code = data.code ?? -1;
  const msg = data.msg ?? "";
  return {
    accountId,
    code,
    msg,
  };
}

export async function stopEnvironments(
  port: string,
  accountIds: string[],
): Promise<EnvBatchResult> {
  const results: EnvActionResult[] = [];
  for (const id of accountIds) {
    if (!id) continue;
    try {
      const res = await stopEnvironment(port, id);
      results.push(res);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      results.push({
        accountId: id,
        code: -1,
        msg: message,
      });
    }
  }
  return { results };
}
