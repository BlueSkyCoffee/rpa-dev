<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import { Refresh, Plus, View, User } from "@element-plus/icons-vue";

type WorkItem = {
  work_id: string;
  title: string;
  content: string;
  image_path: string;
  published_at: string;
};

type WorkViewItem = {
  work_id: string;
  view_date: string;
  views: number;
  likes: number;
};

type AccountDailyItem = {
  account_id: string;
  account_name: string;
  stat_date: string;
  follower_count: number;
  like_count: number;
  follow_count: number;
};

const props = defineProps<{ active: boolean }>();

const works = ref<WorkItem[]>([]);
const viewRows = ref<WorkViewItem[]>([]);
const accountRows = ref<AccountDailyItem[]>([]);
const viewLoading = ref(false);
const accountLoading = ref(false);
const activeTable = ref<"views" | "accounts">("views");

const pageViews = ref(1);
const pageSizeViews = ref(10);
const pageAccounts = ref(1);
const pageSizeAccounts = ref(10);

const ensureApi = (method: keyof Window["api"]): Window["api"] | null => {
  const api = window.api as unknown as Record<string, unknown> | undefined;
  if (!api || typeof api[method] !== "function") {
    ElMessage.error("预加载接口未注入或版本过旧，请重启应用");
    return null;
  }
  return window.api;
};

const getToday = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const loadWorks = async (): Promise<void> => {
  const api = ensureApi("getWorks");
  if (!api) return;
  const rows = (await api.getWorks()) as WorkItem[];
  works.value = rows;
};

const loadWorkViews = async (): Promise<void> => {
  const api = ensureApi("getWorkViews");
  if (!api) return;
  viewLoading.value = true;
  try {
    const rows = (await api.getWorkViews()) as WorkViewItem[];
    viewRows.value = rows;
    pageViews.value = 1;
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "浏览量数据获取失败";
    ElMessage.error(message);
  } finally {
    viewLoading.value = false;
  }
};

const loadAccountDaily = async (): Promise<void> => {
  const api = ensureApi("getAccountDaily");
  if (!api) return;
  accountLoading.value = true;
  try {
    const rows = (await api.getAccountDaily()) as AccountDailyItem[];
    accountRows.value = rows;
    pageAccounts.value = 1;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "账号数据获取失败";
    ElMessage.error(message);
  } finally {
    accountLoading.value = false;
  }
};

const handleRefresh = async (): Promise<void> => {
  await loadWorks();
  await loadWorkViews();
  await loadAccountDaily();
};

const handleCollectWorkViews = async (): Promise<void> => {
  const api = ensureApi("saveWorkView");
  if (!api) return;
  const today = getToday();
  if (works.value.length === 0) {
    ElMessage.warning("请先在作品页录入作品");
    return;
  }
  const todaySet = new Set(
    viewRows.value
      .filter((row) => row.view_date === today)
      .map((r) => r.work_id),
  );
  let saved = 0;
  for (const work of works.value) {
    if (todaySet.has(work.work_id)) continue;
    const last = viewRows.value.find((row) => row.work_id === work.work_id);
    const nextViews = last ? Math.max(0, last.views + 1) : 0;
    const nextLikes = last ? Math.max(0, last.likes + 1) : 0;
    await api.saveWorkView({
      work_id: work.work_id,
      view_date: today,
      views: nextViews,
      likes: nextLikes,
    });
    saved += 1;
  }
  if (saved === 0) {
    ElMessage.info("今日浏览量已记录");
  } else {
    ElMessage.success("今日浏览量记录完成");
  }
  await loadWorkViews();
};

const handleCollectAccountDaily = async (): Promise<void> => {
  const api = ensureApi("saveAccountDaily");
  if (!api) return;
  const today = getToday();
  if (accountRows.value.length === 0) {
    ElMessage.warning("请先录入账号数据");
    return;
  }
  const accountSet = new Set(
    accountRows.value
      .filter((row) => row.stat_date === today)
      .map((r) => r.account_id),
  );
  const latestByAccount = new Map<string, AccountDailyItem>();
  for (const row of accountRows.value) {
    if (!latestByAccount.has(row.account_id)) {
      latestByAccount.set(row.account_id, row);
    }
  }
  let saved = 0;
  for (const row of latestByAccount.values()) {
    if (accountSet.has(row.account_id)) continue;
    await api.saveAccountDaily({
      account_id: row.account_id,
      account_name: row.account_name,
      stat_date: today,
      follower_count: row.follower_count + 1,
      like_count: row.like_count + 1,
      follow_count: row.follow_count,
    });
    saved += 1;
  }
  if (saved === 0) {
    ElMessage.info("今日账号数据已记录");
  } else {
    ElMessage.success("今日账号数据记录完成");
  }
  await loadAccountDaily();
};

const handleAddAccount = async (): Promise<void> => {
  const api = ensureApi("saveAccountDaily");
  if (!api) return;
  const today = getToday();
  await api.saveAccountDaily({
    account_id: `ACC_${Date.now()}`,
    account_name: "新账号",
    stat_date: today,
    follower_count: 0,
    like_count: 0,
    follow_count: 0,
  });
  ElMessage.success("账号记录已新增");
  await loadAccountDaily();
};

const viewTableData = computed<WorkViewItem[]>(() => {
  const sorted = [...viewRows.value].sort((a, b) =>
    b.view_date.localeCompare(a.view_date),
  );
  const start = (pageViews.value - 1) * pageSizeViews.value;
  return sorted.slice(start, start + pageSizeViews.value);
});

const accountTableData = computed<AccountDailyItem[]>(() => {
  const sorted = [...accountRows.value].sort((a, b) =>
    b.stat_date.localeCompare(a.stat_date),
  );
  const start = (pageAccounts.value - 1) * pageSizeAccounts.value;
  return sorted.slice(start, start + pageSizeAccounts.value);
});

const aggregateWorkViews = computed(() => {
  const map = new Map<string, { views: number; likes: number }>();
  for (const row of viewRows.value) {
    const entry = map.get(row.view_date) || { views: 0, likes: 0 };
    entry.views += row.views;
    entry.likes += row.likes;
    map.set(row.view_date, entry);
  }
  return Array.from(map.entries())
    .map(([date, value]) => ({ date, ...value }))
    .sort((a, b) => a.date.localeCompare(b.date));
});

const aggregateAccount = computed(() => {
  const map = new Map<
    string,
    { followers: number; likes: number; follows: number }
  >();
  for (const row of accountRows.value) {
    const entry = map.get(row.stat_date) || {
      followers: 0,
      likes: 0,
      follows: 0,
    };
    entry.followers += row.follower_count;
    entry.likes += row.like_count;
    entry.follows += row.follow_count;
    map.set(row.stat_date, entry);
  }
  return Array.from(map.entries())
    .map(([date, value]) => ({ date, ...value }))
    .sort((a, b) => a.date.localeCompare(b.date));
});

const buildLinePoints = (
  values: number[],
  width: number,
  height: number,
  padding: number,
): string => {
  if (values.length === 0) return "";
  const max = Math.max(...values, 1);
  const stepX =
    values.length === 1 ? 0 : (width - padding * 2) / (values.length - 1);
  return values
    .map((value, index) => {
      const x = padding + stepX * index;
      const y = height - padding - (value / max) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");
};

const viewSeries = computed(() => {
  const values = aggregateWorkViews.value.map((item) => item.views);
  return buildLinePoints(values, 600, 220, 24);
});

const likeSeries = computed(() => {
  const values = aggregateWorkViews.value.map((item) => item.likes);
  return buildLinePoints(values, 600, 220, 24);
});

const followerSeries = computed(() => {
  const values = aggregateAccount.value.map((item) => item.followers);
  return buildLinePoints(values, 600, 220, 24);
});

const statDates = computed(() =>
  aggregateWorkViews.value.map((item) => item.date),
);
const accountDates = computed(() =>
  aggregateAccount.value.map((item) => item.date),
);

watch(
  () => props.active,
  async (value) => {
    if (value) {
      await handleRefresh();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="tab-content analysis-tab">
    <div class="toolbar">
      <div class="button-group horizontal">
        <el-radio-group v-model="activeTable" size="small">
          <el-radio-button value="views">浏览量表</el-radio-button>
          <el-radio-button value="accounts">账号粉丝表</el-radio-button>
        </el-radio-group>
      </div>
      <div class="button-group horizontal">
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="View"
          @click="handleCollectWorkViews"
        />
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="User"
          @click="handleCollectAccountDaily"
        />
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="Plus"
          @click="handleAddAccount"
        />
      </div>
      <div class="button-group horizontal">
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="Refresh"
          @click="handleRefresh"
        />
      </div>
    </div>

    <div class="analysis-grid">
      <div v-show="activeTable === 'views'" class="analysis-section">
        <div class="section-title">浏览量表</div>
        <div class="table-container">
          <el-table
            v-loading="viewLoading"
            :data="viewTableData"
            height="100%"
            border
            stripe
            size="small"
          >
            <el-table-column
              prop="work_id"
              label="作品ID"
              min-width="160"
              show-overflow-tooltip
            />
            <el-table-column
              prop="view_date"
              label="时间"
              width="140"
              align="center"
            />
            <el-table-column
              prop="views"
              label="浏览量"
              width="100"
              align="center"
            />
            <el-table-column
              prop="likes"
              label="点赞数"
              width="100"
              align="center"
            />
            <template #empty>
              <el-empty description="暂无浏览记录" :image-size="100" />
            </template>
          </el-table>
        </div>
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="pageViews"
            v-model:page-size="pageSizeViews"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="viewRows.length"
            background
            size="small"
          />
        </div>
      </div>

      <div v-show="activeTable === 'accounts'" class="analysis-section">
        <div class="section-title">账号粉丝表</div>
        <div class="table-container">
          <el-table
            v-loading="accountLoading"
            :data="accountTableData"
            height="100%"
            border
            stripe
            size="small"
          >
            <el-table-column
              prop="account_id"
              label="账号ID"
              min-width="140"
              show-overflow-tooltip
            />
            <el-table-column
              prop="account_name"
              label="账号名称"
              min-width="140"
              show-overflow-tooltip
            />
            <el-table-column
              prop="stat_date"
              label="时间"
              width="140"
              align="center"
            />
            <el-table-column
              prop="follower_count"
              label="粉丝数"
              width="100"
              align="center"
            />
            <el-table-column
              prop="like_count"
              label="点赞数"
              width="100"
              align="center"
            />
            <el-table-column
              prop="follow_count"
              label="关注数"
              width="100"
              align="center"
            />
            <template #empty>
              <el-empty description="暂无账号记录" :image-size="100" />
            </template>
          </el-table>
        </div>
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="pageAccounts"
            v-model:page-size="pageSizeAccounts"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="accountRows.length"
            background
            size="small"
          />
        </div>
      </div>
    </div>

    <div class="analysis-charts">
      <div v-show="activeTable === 'views'" class="chart-card">
        <div class="chart-title">浏览量趋势</div>
        <svg class="chart-svg" viewBox="0 0 600 220" preserveAspectRatio="none">
          <polyline class="chart-line line-views" :points="viewSeries" />
          <polyline class="chart-line line-likes" :points="likeSeries" />
          <text x="24" y="16" class="chart-label">浏览</text>
          <text x="84" y="16" class="chart-label line-likes-label">点赞</text>
          <text x="24" y="210" class="chart-date">
            {{ statDates[0] || "" }}
          </text>
          <text x="480" y="210" class="chart-date">
            {{ statDates[statDates.length - 1] || "" }}
          </text>
        </svg>
      </div>
      <div v-show="activeTable === 'accounts'" class="chart-card">
        <div class="chart-title">粉丝趋势</div>
        <svg class="chart-svg" viewBox="0 0 600 220" preserveAspectRatio="none">
          <polyline
            class="chart-line line-followers"
            :points="followerSeries"
          />
          <text x="24" y="16" class="chart-label">粉丝</text>
          <text x="24" y="210" class="chart-date">
            {{ accountDates[0] || "" }}
          </text>
          <text x="480" y="210" class="chart-date">
            {{ accountDates[accountDates.length - 1] || "" }}
          </text>
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.analysis-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.analysis-section {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
  color: var(--text-primary);
}

.analysis-charts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 10px;
}

.chart-card {
  background: var(--panel-bg);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 8px;
}

.chart-title {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.chart-svg {
  width: 100%;
  height: 220px;
  background: var(--panel-bg);
}

.chart-line {
  fill: none;
  stroke-width: 2;
}

.line-views {
  stroke: #00c2ff;
}

.line-likes {
  stroke: #ff7a45;
}

.line-followers {
  stroke: #52c41a;
}

.chart-label {
  fill: #9aa4b2;
  font-size: 12px;
}

.line-likes-label {
  fill: #ff7a45;
}

.chart-date {
  fill: #7f8a99;
  font-size: 11px;
}

@media (max-width: 980px) {
  .analysis-grid,
  .analysis-charts {
    grid-template-columns: 1fr;
  }
}
</style>
