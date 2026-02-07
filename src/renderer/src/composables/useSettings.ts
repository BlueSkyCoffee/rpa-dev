import { ref, computed, watch, type Ref, type ComputedRef } from "vue";

type SettingsForm = {
  themeMode: "light" | "dark" | "system";
  alwaysOnTop: boolean;
  filterEmptyDetails: boolean;
  envApiPort: string;
  rpaStartMode: "headed" | "headless";
  rpaFinishAction: "keep" | "close";
  downloadDir: string;
  logPath: string;
  aiEnabled: boolean;
  aiBaseUrl: string;
  aiApiKey: string;
  aiModel: string;
  webhookEnabled: boolean;
  webhookUrl: string;
  webhookSecret: string;
  publishMode: "auto" | "manual";
};

export type SettingsContext = {
  settingsForm: Ref<SettingsForm>;
  envApiStatus: Ref<"idle" | "checking" | "ok" | "fail">;
  envApiStatusMessage: Ref<string>;
  envApiStatusLabel: ComputedRef<string>;
  loadSettings: () => Promise<void>;
  checkEnvApi: (silent: boolean) => Promise<boolean>;
};

export const SettingsKey = Symbol("SettingsKey");

export const useSettings = (): SettingsContext => {
  const defaultSettings: SettingsForm = {
    themeMode: "dark",
    alwaysOnTop: false,
    filterEmptyDetails: false,
    envApiPort: "",
    rpaStartMode: "headed",
    rpaFinishAction: "close",
    downloadDir: "",
    logPath: "",
    aiEnabled: false,
    aiBaseUrl: "",
    aiApiKey: "",
    aiModel: "",
    webhookEnabled: false,
    webhookUrl: "",
    webhookSecret: "",
    publishMode: "manual",
  };

  const settingsForm = ref<SettingsForm>({ ...defaultSettings });
  const envApiStatus = ref<"idle" | "checking" | "ok" | "fail">("idle");
  const envApiStatusMessage = ref("");
  const envApiCheckTimer = ref<ReturnType<typeof setTimeout> | null>(null);
  const systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const envApiStatusLabel = computed(() => {
    if (envApiStatus.value === "checking") return "检测中";
    if (envApiStatus.value === "ok") return "正常";
    if (envApiStatus.value === "fail") return "异常";
    return "未检测";
  });
  const applyTheme = (mode: SettingsForm["themeMode"]): void => {
    const isDark =
      mode === "dark" || (mode === "system" && systemThemeQuery.matches);
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };
  const resolveThemeMode = (value: {
    themeMode?: SettingsForm["themeMode"];
    darkMode?: boolean;
  }): SettingsForm["themeMode"] => {
    if (value.themeMode) {
      return value.themeMode;
    }
    if (typeof value.darkMode === "boolean") {
      return value.darkMode ? "dark" : "light";
    }
    return defaultSettings.themeMode;
  };

  watch(
    settingsForm,
    (newVal) => {
      localStorage.setItem("app-settings", JSON.stringify(newVal));
      applyTheme(newVal.themeMode);
      window.api.setAlwaysOnTop(newVal.alwaysOnTop);
    },
    { deep: true },
  );
  systemThemeQuery.addEventListener("change", () => {
    if (settingsForm.value.themeMode === "system") {
      applyTheme("system");
    }
  });

  const loadSettings = async (): Promise<void> => {
    try {
      const saved = localStorage.getItem("app-settings");
      if (saved) {
        const parsed = JSON.parse(saved);
        settingsForm.value = {
          ...defaultSettings,
          ...parsed,
          themeMode: resolveThemeMode(parsed),
        };
      }
      applyTheme(settingsForm.value.themeMode);
      window.api.setAlwaysOnTop(settingsForm.value.alwaysOnTop);
      const paths = await window.api.getAppPaths();
      settingsForm.value.downloadDir = paths.downloads;
      settingsForm.value.logPath = paths.logs;
    } catch (error) {
      console.error("加载设置失败:", error);
    }
  };

  const checkEnvApi = async (silent: boolean): Promise<boolean> => {
    const port = settingsForm.value.envApiPort.trim();
    if (!port) {
      envApiStatus.value = "idle";
      envApiStatusMessage.value = "";
      return false;
    }
    envApiStatus.value = "checking";
    try {
      const result = await window.api.envApiStatus(port);
      envApiStatusMessage.value = result.msg ?? "";
      if (result.ok) {
        envApiStatus.value = "ok";
        return true;
      }
      envApiStatus.value = "fail";
      if (!silent) {
        return false;
      }
      return false;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "接口异常";
      envApiStatus.value = "fail";
      envApiStatusMessage.value = message;
      if (!silent) {
        return false;
      }
      return false;
    }
  };

  watch(
    () => settingsForm.value.envApiPort,
    (value) => {
      if (envApiCheckTimer.value) {
        clearTimeout(envApiCheckTimer.value);
      }
      if (!value) {
        envApiStatus.value = "idle";
        envApiStatusMessage.value = "";
        return;
      }
      envApiStatus.value = "checking";
      envApiCheckTimer.value = setTimeout(() => {
        checkEnvApi(true);
      }, 500);
    },
  );

  return {
    settingsForm,
    envApiStatus,
    envApiStatusMessage,
    envApiStatusLabel,
    loadSettings,
    checkEnvApi,
  };
};
