<script setup lang="ts">
import { ref, computed, watch, inject } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Search, Delete, Download, Refresh } from "@element-plus/icons-vue";
import {
  SettingsKey,
  type SettingsContext,
} from "@renderer/composables/useSettings";

type ExportFormat = "txt" | "json" | "excel" | "csv";

type QueryRecord = {
  query_ip: string;
  account_host?: string | null;
  account_port?: string | null;
  account_user?: string | null;
  account_pass?: string | null;
  bridge_host?: string | null;
  bridge_port?: string | null;
  bridge_user?: string | null;
  bridge_pass?: string | null;
  created_at?: string | null;
  success?: boolean;
  error?: string;
};

type HistoryRecord = QueryRecord & {
  id: number;
};

type SortOrder = "ascending" | "descending" | null;

const props = defineProps<{ active: boolean }>();
const settings = inject<SettingsContext>(SettingsKey);
if (!settings) {
  throw new Error("Settings not provided");
}
const settingsForm = settings.settingsForm;

const historySearch = ref("");
const historyData = ref<HistoryRecord[]>([]);
const historyLoading = ref(false);
const historyPage = ref(1);
const historyPageSize = ref(15);
const selectedHistoryRows = ref<HistoryRecord[]>([]);
const historySortProp = ref("");
const historySortOrder = ref<SortOrder>(null);

const detailVisible = ref(false);
const detailRecord = ref<HistoryRecord | null>(null);

const getTaskName = (item: HistoryRecord): string => {
  return `RPA_TASK_${item.id ?? ""}`;
};

const getEnvSerial = (item: HistoryRecord): string => {
  return String(item.id ?? "");
};

const getEnvName = (item: HistoryRecord): string => {
  return cleanHtml(item.query_ip);
};

const getStatusText = (item: HistoryRecord): string => {
  if (item.success === true) return "执行完成";
  if (item.success === false || item.error) return "执行异常";
  return "未知";
};

const getStartTime = (item: HistoryRecord): string => {
  return item.created_at ?? "";
};

const getEndTime = (item: HistoryRecord): string => {
  return item.created_at ?? "";
};

const filteredHistory = computed<HistoryRecord[]>(() => {
  if (!historySearch.value) return historyData.value;
  const search = historySearch.value.toLowerCase();
  return historyData.value.filter(
    (item) =>
      item.query_ip.toLowerCase().includes(search) ||
      (item.account_host ?? "").toLowerCase().includes(search) ||
      (item.bridge_host ?? "").toLowerCase().includes(search),
  );
});

const hasDetailContent = (item: HistoryRecord): boolean => {
  const accountParts = [
    cleanHtml(item.account_host),
    cleanHtml(item.account_port),
    cleanHtml(item.account_user),
    cleanHtml(item.account_pass),
  ];
  const bridgeParts = [
    cleanHtml(item.bridge_host),
    cleanHtml(item.bridge_port),
    cleanHtml(item.bridge_user),
    cleanHtml(item.bridge_pass),
  ];
  return [...accountParts, ...bridgeParts].some((part) => part !== "");
};

const displayHistory = computed<HistoryRecord[]>(() => {
  if (!settingsForm.value.filterEmptyDetails) return filteredHistory.value;
  return filteredHistory.value.filter((item) => hasDetailContent(item));
});

const sortedHistory = computed<HistoryRecord[]>(() => {
  if (historySortProp.value !== "created_at" || !historySortOrder.value) {
    return displayHistory.value;
  }
  const sorted = [...displayHistory.value];
  sorted.sort((left, right) => {
    const leftValue = left.created_at ?? "";
    const rightValue = right.created_at ?? "";
    if (historySortOrder.value === "ascending") {
      return leftValue.localeCompare(rightValue);
    }
    return rightValue.localeCompare(leftValue);
  });
  return sorted;
});

const pagedHistory = computed<HistoryRecord[]>(() => {
  const start = (historyPage.value - 1) * historyPageSize.value;
  const end = start + historyPageSize.value;
  return sortedHistory.value.slice(start, end);
});

const cleanHtml = (str: unknown): string => {
  if (!str) return "";
  return String(str)
    .replace(/<[^>]+>/g, "")
    .trim();
};

const handleRefreshHistory = async (): Promise<void> => {
  historyLoading.value = true;
  try {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const history = (await window.api.getHistory()) as HistoryRecord[];
    historyData.value = history;
  } catch {
    ElMessage.error("获取历史记录失败");
  } finally {
    historyLoading.value = false;
  }
};

const handleHistorySelectionChange = (val: HistoryRecord[]): void => {
  selectedHistoryRows.value = val;
};

const handleExportHistory = async (format: ExportFormat): Promise<void> => {
  const dataToExport =
    selectedHistoryRows.value.length > 0
      ? selectedHistoryRows.value
      : historyData.value;
  if (dataToExport.length === 0) {
    ElMessage.warning("没有可导出的历史记录");
    return;
  }
  try {
    const success = await window.api.exportData(
      JSON.parse(JSON.stringify(dataToExport)),
      format,
    );
    if (success) ElMessage.success("导出成功");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "未知错误";
    ElMessage.error(`导出失败: ${message}`);
  }
};

const handleDeleteHistory = async (): Promise<void> => {
  if (selectedHistoryRows.value.length === 0) {
    ElMessage.warning("请先选择要删除的记录");
    return;
  }
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedHistoryRows.value.length} 条记录吗？`,
      "确认删除",
      {
        type: "warning",
        confirmButtonText: "删除",
        cancelButtonText: "取消",
        customClass: "dark-message-box",
      },
    );

    const ids = selectedHistoryRows.value.map((item) => item.id);
    await window.api.deleteHistory(ids);
    ElMessage.success("删除成功");
    handleRefreshHistory();
    selectedHistoryRows.value = [];
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除失败");
    }
  }
};

const handleViewRecord = (row: HistoryRecord): void => {
  detailRecord.value = row;
  detailVisible.value = true;
};

const handleDeleteOne = async (row: HistoryRecord): Promise<void> => {
  try {
    await ElMessageBox.confirm(`确定要删除任务 ${row.id} 吗？`, "确认删除", {
      type: "warning",
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      customClass: "dark-message-box",
    });
    await window.api.deleteHistory([row.id]);
    ElMessage.success("删除成功");
    await handleRefreshHistory();
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除失败");
    }
  }
};

const handleHistorySortChange = (payload: {
  prop: string;
  order: SortOrder;
}): void => {
  historySortProp.value = payload.prop;
  historySortOrder.value = payload.order;
};

watch(
  () => props.active,
  (value) => {
    if (value) {
      handleRefreshHistory();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="tab-content record-tab">
    <div class="toolbar">
      <el-input
        v-model="historySearch"
        placeholder="搜索 IP 或主机..."
        :prefix-icon="Search"
        class="search-input"
        clearable
      />
      <div class="button-group horizontal">
        <el-dropdown @command="handleExportHistory">
          <el-button
            type="primary"
            class="theme-btn icon-only"
            :icon="Download"
          />
          <template #dropdown>
            <el-dropdown-menu class="custom-dropdown">
              <el-dropdown-item command="txt">导出 TXT</el-dropdown-item>
              <el-dropdown-item command="json">导出 JSON</el-dropdown-item>
              <el-dropdown-item command="excel">导出 Excel</el-dropdown-item>
              <el-dropdown-item command="csv">导出 CSV</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button
          type="primary"
          :icon="Delete"
          class="theme-btn icon-only"
          @click="handleDeleteHistory"
        />
        <el-button
          type="primary"
          :icon="Refresh"
          class="theme-btn icon-only refresh-btn"
          :class="{ 'is-loading': historyLoading }"
          @click="handleRefreshHistory"
        />
      </div>
    </div>
    <div class="table-container">
      <el-table
        v-loading="historyLoading"
        :data="pagedHistory"
        height="100%"
        border
        stripe
        size="small"
        @selection-change="handleHistorySelectionChange"
        @sort-change="handleHistorySortChange"
      >
        <el-table-column
          type="selection"
          width="40"
          align="center"
          fixed="left"
        />
        <el-table-column type="index" label="#" width="50" align="center" />
        <el-table-column label="任务名称" min-width="180">
          <template #default="scope">
            {{ getTaskName(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="环境序号" width="100" align="center">
          <template #default="scope">
            {{ getEnvSerial(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="环境名称" min-width="160">
          <template #default="scope">
            {{ getEnvName(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="运行状态" width="120" align="center">
          <template #default="scope">
            {{ getStatusText(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="开始时间" width="170" align="center">
          <template #default="scope">
            {{ getStartTime(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="结束时间" width="170" align="center">
          <template #default="scope">
            {{ getEndTime(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right" align="center">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              class="op-btn"
              @click="handleViewRecord(scope.row)"
            >
              查看
            </el-button>
            <el-button
              type="danger"
              size="small"
              class="op-btn"
              @click="handleDeleteOne(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无历史记录" :image-size="100" />
        </template>
      </el-table>
    </div>
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="historyPage"
        v-model:page-size="historyPageSize"
        :page-sizes="[15, 30, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="filteredHistory.length"
        background
        size="small"
      />
    </div>
    <el-drawer
      v-model="detailVisible"
      title="任务详情"
      size="45%"
      :with-header="true"
    >
      <div v-if="detailRecord" class="rpa-task-detail">
        <p>任务名称：{{ getTaskName(detailRecord) }}</p>
        <p>环境序号：{{ getEnvSerial(detailRecord) }}</p>
        <p>环境名称：{{ getEnvName(detailRecord) }}</p>
        <p>运行状态：{{ getStatusText(detailRecord) }}</p>
        <p>开始时间：{{ getStartTime(detailRecord) }}</p>
        <p>结束时间：{{ getEndTime(detailRecord) }}</p>
        <p>错误信息：{{ detailRecord.error || "-" }}</p>
      </div>
      <div v-else>
        <p>暂无数据</p>
      </div>
    </el-drawer>
  </div>
</template>
