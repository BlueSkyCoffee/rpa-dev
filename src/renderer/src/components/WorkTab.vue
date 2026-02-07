<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Search, Refresh, Plus, FolderOpened } from "@element-plus/icons-vue";

type WorkItem = {
  work_id: string;
  title: string;
  content: string;
  image_path: string;
  published_at: string;
};

const props = defineProps<{ active: boolean }>();

const cachePath = ref("");
const loading = ref(false);
const searchText = ref("");
const tableData = ref<WorkItem[]>([]);
const page = ref(1);
const pageSize = ref(15);

const formVisible = ref(false);
const formLoading = ref(false);
const formData = ref<WorkItem>({
  work_id: "",
  title: "",
  content: "",
  image_path: "",
  published_at: "",
});

const fetchPaths = async (): Promise<void> => {
  const paths = (await window.api.getAppPaths()) as {
    userData: string;
    logs: string;
    downloads: string;
    cache: string;
  };
  cachePath.value = paths.cache || "";
};

const loadWorks = async (): Promise<void> => {
  loading.value = true;
  try {
    const rows = (await window.api.getWorks()) as WorkItem[];
    tableData.value = rows;
    page.value = 1;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "作品数据获取失败";
    ElMessage.error(message);
  } finally {
    loading.value = false;
  }
};

const filteredWorks = computed<WorkItem[]>(() => {
  const keyword = searchText.value.trim().toLowerCase();
  if (!keyword) return tableData.value;
  return tableData.value.filter((item) => {
    return (
      item.work_id.toLowerCase().includes(keyword) ||
      item.title.toLowerCase().includes(keyword) ||
      item.content.toLowerCase().includes(keyword)
    );
  });
});

const pagedWorks = computed<WorkItem[]>(() => {
  const start = (page.value - 1) * pageSize.value;
  return filteredWorks.value.slice(start, start + pageSize.value);
});

const openCreate = (): void => {
  formData.value = {
    work_id: `WORK_${Date.now()}`,
    title: "",
    content: "",
    image_path: "",
    published_at: new Date().toISOString().slice(0, 19).replace("T", " "),
  };
  formVisible.value = true;
};

const handleSave = async (): Promise<void> => {
  const data = { ...formData.value };
  if (!data.work_id || !data.title || !data.content || !data.published_at) {
    ElMessage.warning("请填写完整信息");
    return;
  }
  if (
    cachePath.value &&
    data.image_path &&
    !data.image_path.startsWith(cachePath.value)
  ) {
    ElMessage.warning("图片路径需在缓存目录内");
    return;
  }
  formLoading.value = true;
  try {
    await window.api.saveWork(data);
    ElMessage.success("作品保存成功");
    formVisible.value = false;
    await loadWorks();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "作品保存失败";
    ElMessage.error(message);
  } finally {
    formLoading.value = false;
  }
};

const handleDelete = async (row: WorkItem): Promise<void> => {
  try {
    await ElMessageBox.confirm(`确认删除作品 ${row.work_id} 吗？`, "删除确认", {
      type: "warning",
    });
    await window.api.deleteWork(row.work_id);
    ElMessage.success("删除成功");
    await loadWorks();
  } catch (error: unknown) {
    if (error !== "cancel") {
      const message = error instanceof Error ? error.message : "删除失败";
      ElMessage.error(message);
    }
  }
};

const handleOpenCache = (): void => {
  if (!cachePath.value) {
    ElMessage.warning("缓存目录未获取到");
    return;
  }
  window.api.openPath(cachePath.value);
};

watch(
  () => props.active,
  async (value) => {
    if (value) {
      await fetchPaths();
      await loadWorks();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="tab-content work-tab">
    <div class="toolbar">
      <el-input
        v-model="searchText"
        placeholder="搜索作品ID/标题/内容..."
        :prefix-icon="Search"
        class="search-input"
        clearable
      />
      <div class="button-group horizontal">
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="FolderOpened"
          @click="handleOpenCache"
        />
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="Plus"
          @click="openCreate"
        />
        <el-button
          type="primary"
          class="theme-btn icon-only"
          :icon="Refresh"
          @click="loadWorks"
        />
      </div>
    </div>
    <div class="table-container">
      <el-table
        v-loading="loading"
        :data="pagedWorks"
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
          prop="title"
          label="标题"
          min-width="160"
          show-overflow-tooltip
        />
        <el-table-column
          prop="content"
          label="内容"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column
          prop="image_path"
          label="图片路径"
          min-width="220"
          show-overflow-tooltip
        />
        <el-table-column
          prop="published_at"
          label="发布时间"
          width="170"
          align="center"
        />
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="scope">
            <el-button
              type="danger"
              size="small"
              class="op-btn"
              @click="handleDelete(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无作品" :image-size="100" />
        </template>
      </el-table>
    </div>
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[15, 30, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="filteredWorks.length"
        background
        size="small"
      />
    </div>
    <el-dialog v-model="formVisible" title="新增作品" width="520px">
      <el-form :model="formData" label-width="90px">
        <el-form-item label="作品ID">
          <el-input v-model="formData.work_id" />
        </el-form-item>
        <el-form-item label="标题">
          <el-input v-model="formData.title" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="formData.content" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="图片路径">
          <el-input v-model="formData.image_path" />
        </el-form-item>
        <el-form-item label="发布时间">
          <el-date-picker
            v-model="formData.published_at"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="formLoading" @click="handleSave"
          >保存</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>
