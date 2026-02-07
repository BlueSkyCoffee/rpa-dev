<script setup lang="ts">
import { ref, computed, watch, inject } from "vue";
import { ElMessage } from "element-plus";
import { Search, Refresh, VideoPlay, Close } from "@element-plus/icons-vue";
import {
  SettingsKey,
  type SettingsContext,
} from "@renderer/composables/useSettings";

type EnvRecord = {
  shopId: string;
  serial: number | null;
  name: string;
  notes: string;
  groupName: string;
  labels: string;
};

const runningIds = ref<Set<string>>(new Set());
const rpaDrawerVisible = ref(false);
const rpaDrawerRow = ref<EnvRecord | null>(null);

const settings = inject<SettingsContext>(SettingsKey);
if (!settings) {
  throw new Error("Settings not provided");
}
const settingsForm = settings.settingsForm;
const envApiStatus = settings.envApiStatus;
const envApiStatusMessage = settings.envApiStatusMessage;
const checkEnvApi = settings.checkEnvApi;

const tableData = ref<EnvRecord[]>([]);
const loading = ref(false);
const selectedRows = ref<EnvRecord[]>([]);
const envSearch = ref("");
const envGroupFilter = ref("");
const envPage = ref(1);
const envPageSize = ref(15);
const hasAutoLoaded = ref(false);

const envGroupOptions = computed<string[]>(() => {
  const set = new Set<string>();
  for (const row of tableData.value) {
    if (row.groupName) {
      set.add(row.groupName);
    }
  }
  return Array.from(set);
});

const filteredEnv = computed<EnvRecord[]>(() => {
  let data = [...tableData.value];
  if (envGroupFilter.value) {
    data = data.filter((row) => row.groupName === envGroupFilter.value);
  }
  if (envSearch.value) {
    const search = envSearch.value.toLowerCase();
    data = data.filter((row) => {
      return (
        row.name.toLowerCase().includes(search) ||
        row.notes.toLowerCase().includes(search) ||
        row.groupName.toLowerCase().includes(search) ||
        row.labels.toLowerCase().includes(search)
      );
    });
  }
  return data;
});

const pagedEnv = computed<EnvRecord[]>(() => {
  const start = (envPage.value - 1) * envPageSize.value;
  const end = start + envPageSize.value;
  return filteredEnv.value.slice(start, end);
});

const isRunning = (id: string): boolean => {
  if (!id) return false;
  return runningIds.value.has(id);
};

const updateRunningSet = (ids: string[], started: boolean): void => {
  const next = new Set(runningIds.value);
  for (const id of ids) {
    if (!id) continue;
    if (started) {
      next.add(id);
    } else {
      next.delete(id);
    }
  }
  runningIds.value = next;
};

const handleToggleRow = async (row: EnvRecord): Promise<void> => {
  const port = settingsForm.value.envApiPort.trim();
  if (!port) {
    ElMessage.warning("请先设置接口端口");
    return;
  }
  if (isRunning(row.shopId)) {
    try {
      const res = (await window.api.envStop(port, row.shopId)) as {
        code?: number;
        msg?: string;
      };
      if ((res.code ?? -1) === 0) {
        updateRunningSet([row.shopId], false);
        ElMessage.success("环境已关闭");
      } else {
        ElMessage.error(res.msg ?? "环境关闭失败");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "环境关闭失败";
      ElMessage.error(message);
    }
    return;
  }
  try {
    const res = (await window.api.envStart(port, row.shopId, false)) as {
      code?: number;
      msg?: string;
    };
    if ((res.code ?? -1) === 0) {
      updateRunningSet([row.shopId], true);
      ElMessage.success("环境已启动");
    } else {
      ElMessage.error(res.msg ?? "环境启动失败");
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "环境启动失败";
    ElMessage.error(message);
  }
};

const openRpaDrawer = (row: EnvRecord): void => {
  rpaDrawerRow.value = row;
  rpaDrawerVisible.value = true;
};

const handleRunRpaSample = async (): Promise<void> => {
  if (!rpaDrawerRow.value) {
    ElMessage.warning("请先选择要操作的环境");
    return;
  }
  const port = settingsForm.value.envApiPort.trim();
  if (!port) {
    ElMessage.warning("请先设置接口端口");
    return;
  }
  try {
    const headless = settingsForm.value.rpaStartMode === "headless";
    const closeAfter = settingsForm.value.rpaFinishAction === "close";
    const result = (await window.api.rpaRunSample(
      port,
      rpaDrawerRow.value.shopId,
      rpaDrawerRow.value.name,
      headless,
      closeAfter,
    )) as {
      success?: boolean;
      message?: string;
    };
    if (result.success) {
      ElMessage.success(result.message ?? "RPA 执行完成");
    } else {
      ElMessage.error(result.message ?? "RPA 执行失败");
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "RPA 执行失败";
    ElMessage.error(message);
  }
};

const loadEnvOnStartup = async (): Promise<void> => {
  const port = settingsForm.value.envApiPort.trim();
  if (!port) {
    return;
  }
  const ok = await checkEnvApi(true);
  if (!ok) {
    return;
  }
  loading.value = true;
  tableData.value = [];
  try {
    const results = (await window.api.envList(port)) as EnvRecord[];
    tableData.value = results;
    envPage.value = 1;
    envApiStatus.value = "ok";
    envApiStatusMessage.value = "success";
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "环境数据获取失败";
    envApiStatus.value = "fail";
    envApiStatusMessage.value = message;
  } finally {
    loading.value = false;
  }
};

watch(
  () => settingsForm.value.envApiPort,
  async (value) => {
    if (!value) {
      hasAutoLoaded.value = false;
      return;
    }
    if (hasAutoLoaded.value) {
      return;
    }
    hasAutoLoaded.value = true;
    await loadEnvOnStartup();
  },
  { immediate: true },
);

const handleQuery = async (): Promise<void> => {
  const port = settingsForm.value.envApiPort.trim();
  if (!port) {
    ElMessage.warning("请先设置接口端口");
    return;
  }

  loading.value = true;
  tableData.value = [];
  try {
    const results = (await window.api.envList(port)) as EnvRecord[];
    tableData.value = results;
    envPage.value = 1;
    envApiStatus.value = "ok";
    envApiStatusMessage.value = "success";
    ElMessage.success("环境数据获取完成");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "环境数据获取失败";
    envApiStatus.value = "fail";
    envApiStatusMessage.value = message;
    ElMessage.error(message);
  } finally {
    loading.value = false;
  }
};

const handleSelectionChange = (val: EnvRecord[]): void => {
  selectedRows.value = val;
};

const handleStartSelected = async (): Promise<void> => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning("请先选择要启动的环境");
    return;
  }
  const port = settingsForm.value.envApiPort.trim();
  if (!port) {
    ElMessage.warning("请先设置接口端口");
    return;
  }
  const ids = selectedRows.value
    .map((row) => row.shopId)
    .filter((id) => Boolean(id));
  if (ids.length === 0) {
    ElMessage.warning("所选环境缺少 ID");
    return;
  }
  try {
    const result = (await window.api.envStartBatch(port, ids)) as {
      results?: { code?: number }[];
    };
    const list = result.results ?? [];
    const successCount = list.filter((item) => item.code === 0).length;
    const failCount = list.length - successCount;
    updateRunningSet(
      ids.filter((_, i) => list[i]?.code === 0),
      true,
    );
    if (successCount > 0) {
      ElMessage.success(`成功启动 ${successCount} 个环境`);
    }
    if (failCount > 0) {
      ElMessage.error(`有 ${failCount} 个环境启动失败`);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "环境启动失败";
    ElMessage.error(message);
  }
};

const handleStopSelected = async (): Promise<void> => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning("请先选择要关闭的环境");
    return;
  }
  const port = settingsForm.value.envApiPort.trim();
  if (!port) {
    ElMessage.warning("请先设置接口端口");
    return;
  }
  const ids = selectedRows.value
    .map((row) => row.shopId)
    .filter((id) => Boolean(id));
  if (ids.length === 0) {
    ElMessage.warning("所选环境缺少 ID");
    return;
  }
  try {
    const result = (await window.api.envStopBatch(port, ids)) as {
      results?: { code?: number }[];
    };
    const list = result.results ?? [];
    const successCount = list.filter((item) => item.code === 0).length;
    const failCount = list.length - successCount;
    updateRunningSet(
      ids.filter((_, i) => list[i]?.code === 0),
      false,
    );
    if (successCount > 0) {
      ElMessage.success(`成功关闭 ${successCount} 个环境`);
    }
    if (failCount > 0) {
      ElMessage.error(`有 ${failCount} 个环境关闭失败`);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "环境关闭失败";
    ElMessage.error(message);
  }
};
</script>

<template>
  <div class="tab-content env-tab">
    <div class="toolbar">
      <div class="toolbar-left">
        <el-input
          v-model="envSearch"
          placeholder="搜索名称/备注/标签..."
          :prefix-icon="Search"
          class="search-input"
          clearable
        />
        <el-select
          v-model="envGroupFilter"
          placeholder="分组"
          clearable
          class="group-select"
        >
          <el-option
            v-for="group in envGroupOptions"
            :key="group"
            :label="group || '未分组'"
            :value="group"
          />
        </el-select>
      </div>
      <div class="button-group horizontal">
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="VideoPlay"
          @click="handleStartSelected"
        />
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="Close"
          @click="handleStopSelected"
        />
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="Refresh"
          :loading="loading"
          @click="handleQuery"
        />
      </div>
    </div>
    <div class="table-container">
      <el-table
        v-loading="loading"
        :data="pagedEnv"
        height="100%"
        border
        stripe
        size="small"
        @selection-change="handleSelectionChange"
      >
        <el-table-column
          type="selection"
          width="40"
          align="center"
          fixed="left"
        />
        <el-table-column
          prop="serial"
          label="序号"
          width="80"
          align="center"
          sortable
        />
        <el-table-column
          prop="name"
          label="名称"
          min-width="120"
          show-overflow-tooltip
        />
        <el-table-column
          prop="notes"
          label="备注"
          min-width="120"
          show-overflow-tooltip
        >
          <template #default="scope">
            {{ scope.row.notes || "-" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="groupName"
          label="分组名称"
          min-width="120"
          show-overflow-tooltip
        >
          <template #default="scope">
            {{ scope.row.groupName || "-" }}
          </template>
        </el-table-column>
        <el-table-column
          prop="labels"
          label="标签"
          min-width="120"
          show-overflow-tooltip
        >
          <template #default="scope">
            {{ scope.row.labels || "-" }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="110" align="center">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              class="op-btn"
              @click="handleToggleRow(scope.row)"
            >
              {{ isRunning(scope.row.shopId) ? "关闭" : "启动" }}
            </el-button>
            <el-button
              type="primary"
              size="small"
              class="op-btn"
              @click="openRpaDrawer(scope.row)"
            >
              RPA
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无数据" :image-size="100" />
        </template>
      </el-table>
    </div>
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="envPage"
        v-model:page-size="envPageSize"
        :page-sizes="[15, 30, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="filteredEnv.length"
        background
        size="small"
      />
    </div>
    <el-drawer
      v-model="rpaDrawerVisible"
      :title="rpaDrawerRow ? `RPA 选择 - ${rpaDrawerRow.name}` : 'RPA 选择'"
      size="45%"
      :with-header="true"
    >
      <div class="rpa-drawer-content">
        <p>当前环境：{{ rpaDrawerRow?.name || "-" }}</p>
        <p>示例：使用浏览器连接 Google 并搜索“指纹浏览器”</p>
        <el-button type="primary" class="theme-btn" @click="handleRunRpaSample">
          执行示例 RPA 任务
        </el-button>
      </div>
    </el-drawer>
  </div>
</template>
