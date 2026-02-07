import log from "./logger";
import { startEnvironment } from "./query";
import { loadDefaultRpaScript, resolveArtifactsDir, runRpaWithCdp } from "../rpa";

export const runSampleRpaTask = async (
  port: string,
  accountId: string,
  headless: boolean,
): Promise<{ success: boolean; message: string }> => {
  log.info(`RPA 任务开始, port=${port}, accountId=${accountId}`);
  const env = await startEnvironment(port, accountId, headless);
  if (env.code !== 0) {
    const msg = env.msg ?? "环境启动失败";
    log.error(`RPA 任务环境启动失败: ${msg}`);
    return { success: false, message: msg };
  }
  const wsUrl = env.puppeteer;
  if (!wsUrl) {
    const msg = "RPA 任务未获取到 puppeteer WebSocket 地址";
    log.error(msg);
    return { success: false, message: msg };
  }
  const steps = loadDefaultRpaScript();
  if (!steps) {
    return { success: false, message: "未找到 RPA 脚本" };
  }
  log.info(`RPA 任务使用 puppeteer WebSocket: ${wsUrl}`);
  const artifactsDir = resolveArtifactsDir();
  return await runRpaWithCdp(wsUrl, steps, { artifactsDir });
};
