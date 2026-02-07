// 导入 Electron 的 contextBridge 和 ipcRenderer 模块
import { contextBridge, ipcRenderer } from "electron";
// 导入 electron-toolkit 提供的预加载 API
import { electronAPI } from "@electron-toolkit/preload";

/**
 * 自定义渲染进程可调用的 API
 * 通过 ipcRenderer 向主进程发送消息或调用函数
 */
const api = {
  // 批量查询 IP 接口
  queryIps: (ips: string[]) => ipcRenderer.invoke("query-ips", ips),
  // 获取本地查询历史接口
  getHistory: () => ipcRenderer.invoke("get-history"),
  // 获取服务器日志接口
  getServerLogs: () => ipcRenderer.invoke("get-server-logs"),
  // 导出数据接口，支持多种格式
  exportData: (
    data: Record<string, unknown>[],
    format: "txt" | "json" | "excel" | "csv",
  ) => ipcRenderer.invoke("export-data", data, format),
  // 复制文本到剪切板接口
  copyToClipboard: (text: string) =>
    ipcRenderer.send("copy-to-clipboard", text),
  // 清空历史记录接口
  clearHistory: () => ipcRenderer.invoke("clear-history"),
  // 删除指定历史记录接口
  deleteHistory: (ids: number[]) => ipcRenderer.invoke("delete-history", ids),
  getWorks: () => ipcRenderer.invoke("get-works"),
  saveWork: (data: {
    work_id: string;
    title: string;
    content: string;
    image_path: string;
    published_at: string;
  }) => ipcRenderer.invoke("save-work", data),
  deleteWork: (workId: string) => ipcRenderer.invoke("delete-work", workId),
  getWorkViews: () => ipcRenderer.invoke("get-work-views"),
  saveWorkView: (data: {
    work_id: string;
    view_date: string;
    views: number;
    likes: number;
  }) => ipcRenderer.invoke("save-work-view", data),
  getAccountDaily: () => ipcRenderer.invoke("get-account-daily"),
  saveAccountDaily: (data: {
    account_id: string;
    account_name: string;
    stat_date: string;
    follower_count: number;
    like_count: number;
    follow_count: number;
  }) => ipcRenderer.invoke("save-account-daily", data),
  // 获取路径接口
  getAppPaths: () => ipcRenderer.invoke("get-app-paths"),
  // 打开路径接口
  openPath: (path: string) => ipcRenderer.send("open-path", path),
  // 获取应用日志
  getAppLogs: () => ipcRenderer.invoke("get-app-logs"),
  // 设置窗口置顶
  setAlwaysOnTop: (flag: boolean) =>
    ipcRenderer.send("set-always-on-top", flag),
  // 环境 API 状态检测
  envApiStatus: (port: string) => ipcRenderer.invoke("env-api-status", port),
  // 环境数据获取
  envList: (port: string) => ipcRenderer.invoke("env-list", port),
  // 启动单个环境
  envStart: (port: string, accountId: string, headless?: boolean) =>
    ipcRenderer.invoke("env-start", port, accountId, headless),
  // 批量启动环境
  envStartBatch: (port: string, accountIds: string[], headless?: boolean) =>
    ipcRenderer.invoke("env-start-batch", port, accountIds, headless),
  // 关闭单个环境
  envStop: (port: string, accountId: string) =>
    ipcRenderer.invoke("env-stop", port, accountId),
  // 批量关闭环境
  envStopBatch: (port: string, accountIds: string[]) =>
    ipcRenderer.invoke("env-stop-batch", port, accountIds),
  // 执行示例 RPA 任务
  rpaRunSample: (
    port: string,
    accountId: string,
    envName: string,
    headless: boolean,
    closeAfter: boolean,
  ) =>
    ipcRenderer.invoke(
      "rpa-run-sample",
      port,
      accountId,
      envName,
      headless,
      closeAfter,
    ),
};

/**
 * 使用 contextBridge 将 API 安全地暴露给渲染进程
 * 仅在启用了上下文隔离时有效
 */
if (process.contextIsolated) {
  try {
    // 暴露默认的 electron API
    contextBridge.exposeInMainWorld("electron", electronAPI);
    // 暴露自定义的业务 API
    contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    // 打印暴露失败的错误
    console.error(error);
  }
} else {
  // 如果未启用上下文隔离，则直接挂载到 window 对象上
  // @ts-ignore (在 dts 文件中定义)
  window.electron = electronAPI;
  // @ts-ignore (在 dts 文件中定义)
  window.api = api;
}
