import { ElectronAPI } from "@electron-toolkit/preload";

declare global {
  interface Window {
    electron: ElectronAPI;
    api: {
      queryIps: (ips: string[]) => Promise<Record<string, unknown>[]>;
      getHistory: () => Promise<Record<string, unknown>[]>;
      getServerLogs: () => Promise<unknown>;
      exportData: (
        data: Record<string, unknown>[],
        format: "txt" | "json" | "excel" | "csv",
      ) => Promise<boolean>;
      copyToClipboard: (text: string) => void;
      clearHistory: () => Promise<void>;
      getWorks: () => Promise<Record<string, unknown>[]>;
      saveWork: (data: {
        work_id: string;
        title: string;
        content: string;
        image_path: string;
        published_at: string;
      }) => Promise<unknown>;
      deleteWork: (workId: string) => Promise<unknown>;
      getWorkViews: () => Promise<Record<string, unknown>[]>;
      saveWorkView: (data: {
        work_id: string;
        view_date: string;
        views: number;
        likes: number;
      }) => Promise<unknown>;
      getAccountDaily: () => Promise<Record<string, unknown>[]>;
      saveAccountDaily: (data: {
        account_id: string;
        account_name: string;
        stat_date: string;
        follower_count: number;
        like_count: number;
        follow_count: number;
      }) => Promise<unknown>;
      getAppPaths: () => Promise<{
        userData: string;
        logs: string;
        downloads: string;
        cache: string;
      }>;
      openPath: (path: string) => void;
      getAppLogs: () => Promise<Record<string, unknown>[]>;
      deleteHistory: (ids: number[]) => Promise<unknown>;
      setAlwaysOnTop: (flag: boolean) => void;
      envApiStatus: (port: string) => Promise<{ ok: boolean; msg: string }>;
      envList: (port: string) => Promise<Record<string, unknown>[]>;
      envStart: (
        port: string,
        accountId: string,
        headless?: boolean,
      ) => Promise<Record<string, unknown>>;
      envStartBatch: (
        port: string,
        accountIds: string[],
        headless?: boolean,
      ) => Promise<Record<string, unknown>>;
      envStop: (
        port: string,
        accountId: string,
      ) => Promise<Record<string, unknown>>;
      envStopBatch: (
        port: string,
        accountIds: string[],
      ) => Promise<Record<string, unknown>>;
      rpaRunSample: (
        port: string,
        accountId: string,
        envName: string,
        headless: boolean,
        closeAfter: boolean,
      ) => Promise<{ success?: boolean; message?: string }>;
    };
  }
}
