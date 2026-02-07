import { app, shell, clipboard, ipcMain } from "electron";
import { join } from "path";
import * as fs from "fs";
import { dbOps } from "../modules/db";
import { exportData } from "../modules/export";
import {
  batchQueryIps,
  queryServerLogs,
  checkEnvApiStatus,
  fetchEnvironmentList,
  startEnvironment,
  startEnvironments,
  stopEnvironment,
  stopEnvironments,
} from "../modules/query";
import { runSampleRpaTask } from "../modules/rpa";
import log from "../modules/logger";
import { getMainWindow } from "../app/window";

export const registerIpcHandlers = (): void => {
  ipcMain.handle("query-ips", async (_, ips: string[]) => {
    log.info("收到批量查询请求:", ips);
    return await batchQueryIps(ips);
  });

  ipcMain.handle("get-history", async () => {
    return dbOps.getAllResults();
  });

  ipcMain.handle("get-server-logs", async () => {
    return await queryServerLogs();
  });

  ipcMain.handle(
    "export-data",
    async (
      _,
      data: Record<string, unknown>[],
      format: "txt" | "json" | "excel" | "csv",
    ) => {
      return await exportData(data, format);
    },
  );

  ipcMain.on("copy-to-clipboard", (_, text: string) => {
    clipboard.writeText(text);
  });

  ipcMain.handle("clear-history", async () => {
    return dbOps.clearAll();
  });

  ipcMain.handle("delete-history", async (_, ids: number[]) => {
    return dbOps.deleteResults(ids);
  });

  ipcMain.handle("get-works", async () => {
    return dbOps.getWorks();
  });

  ipcMain.handle(
    "save-work",
    async (
      _,
      data: {
        work_id: string;
        title: string;
        content: string;
        image_path: string;
        published_at: string;
      },
    ) => {
      return dbOps.saveWork(data);
    },
  );

  ipcMain.handle("delete-work", async (_, workId: string) => {
    return dbOps.deleteWork(workId);
  });

  ipcMain.handle("get-work-views", async () => {
    return dbOps.getWorkViews();
  });

  ipcMain.handle(
    "save-work-view",
    async (
      _,
      data: {
        work_id: string;
        view_date: string;
        views: number;
        likes: number;
      },
    ) => {
      return dbOps.saveWorkView(data);
    },
  );

  ipcMain.handle("get-account-daily", async () => {
    return dbOps.getAccountDaily();
  });

  ipcMain.handle(
    "save-account-daily",
    async (
      _,
      data: {
        account_id: string;
        account_name: string;
        stat_date: string;
        follower_count: number;
        like_count: number;
        follow_count: number;
      },
    ) => {
      return dbOps.saveAccountDaily(data);
    },
  );

  ipcMain.handle("get-app-paths", () => {
    return {
      userData: app.getPath("userData"),
      logs: join(app.getPath("userData"), "logs"),
      downloads: app.getPath("downloads"),
      cache: join(app.getPath("userData"), "cache"),
    };
  });

  ipcMain.on("open-path", (_, fullPath: string) => {
    shell.openPath(fullPath);
  });

  ipcMain.handle("get-app-logs", async () => {
    try {
      const logDir = join(app.getPath("userData"), "logs");
      const logFile = join(logDir, "main.log");

      if (!fs.existsSync(logFile)) {
        return [];
      }

      const content = fs.readFileSync(logFile, "utf-8");
      const lines = content.split("\n").filter((line) => line.trim());

      const parsedLogs = lines
        .map((line) => {
          let match = line.match(/^\[(.*?)\] \[(.*?)\] (.*)$/);
          if (match) {
            return {
              time: match[1],
              level: match[2],
              message: match[3],
            };
          }

          match = line.match(/^(.+?) \[(.*?)\] (.*)$/);
          if (match) {
            return {
              time: match[1],
              level: match[2],
              message: match[3],
            };
          }

          const timeMatch = line.match(
            /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})/,
          );
          const time = timeMatch ? timeMatch[1] : "";

          return {
            time: time,
            level: "info",
            message: line,
          };
        })
        .reverse();

      return parsedLogs;
    } catch (error) {
      log.error("读取应用日志失败:", error);
      return [];
    }
  });

  ipcMain.on("set-always-on-top", (_, isAlwaysOnTop: boolean) => {
    const window = getMainWindow();
    if (window) {
      window.setAlwaysOnTop(isAlwaysOnTop);
    }
  });

  ipcMain.handle("env-api-status", async (_, port: string) => {
    return await checkEnvApiStatus(port);
  });

  ipcMain.handle("env-list", async (_, port: string) => {
    return await fetchEnvironmentList(port);
  });

  ipcMain.handle(
    "env-start",
    async (_, port: string, accountId: string, headless?: boolean) => {
      return await startEnvironment(port, accountId, headless);
    },
  );

  ipcMain.handle(
    "env-start-batch",
    async (_, port: string, accountIds: string[], headless?: boolean) => {
      return await startEnvironments(port, accountIds, headless);
    },
  );

  ipcMain.handle("env-stop", async (_, port: string, accountId: string) => {
    return await stopEnvironment(port, accountId);
  });

  ipcMain.handle(
    "env-stop-batch",
    async (_, port: string, accountIds: string[]) => {
      return await stopEnvironments(port, accountIds);
    },
  );

  ipcMain.handle(
    "rpa-run-sample",
    async (
      _,
      port: string,
      accountId: string,
      envName: string,
      headless: boolean,
      closeAfter: boolean,
    ) => {
      log.info(`收到 RPA 任务请求, port=${port}, accountId=${accountId}`);
      const result = await runSampleRpaTask(port, accountId, headless);
      try {
        dbOps.saveRpaResult({
          query_ip: envName?.trim() || accountId,
          rpa_account_id: accountId,
          success: Boolean(result.success),
          error: result.success ? null : (result.message ?? "执行失败"),
        });
      } catch (error) {
        log.error("保存 RPA 记录失败:", error);
      }
      if (closeAfter) {
        try {
          await stopEnvironment(port, accountId);
        } catch (error) {
          log.error("RPA 任务完成后关闭环境失败:", error);
        }
      }
      return result;
    },
  );
};
