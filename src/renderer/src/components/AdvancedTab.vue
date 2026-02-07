<script setup lang="ts">
import { watch, inject } from "vue";
import { FolderOpened, Document } from "@element-plus/icons-vue";
import {
  SettingsKey,
  type SettingsContext,
} from "@renderer/composables/useSettings";

const props = defineProps<{ active: boolean }>();
const settings = inject<SettingsContext>(SettingsKey);
if (!settings) {
  throw new Error("Settings not provided");
}
const settingsForm = settings.settingsForm;
const envApiStatus = settings.envApiStatus;
const envApiStatusLabel = settings.envApiStatusLabel;
const loadSettings = settings.loadSettings;

const openPath = (path: string): void => {
  window.api.openPath(path);
};

watch(
  () => props.active,
  (value) => {
    if (value) {
      loadSettings();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="tab-content advanced-tab">
    <el-scrollbar class="advanced-scroll">
      <el-form
        :model="settingsForm"
        label-width="120px"
        class="settings-form"
        size="default"
      >
        <el-form-item label="主题切换">
          <el-radio-group v-model="settingsForm.themeMode">
            <el-radio-button value="light">浅色</el-radio-button>
            <el-radio-button value="dark">深色</el-radio-button>
            <el-radio-button value="system">系统</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="窗口置顶">
          <el-switch
            v-model="settingsForm.alwaysOnTop"
            inline-prompt
            active-text="开启"
            inactive-text="关闭"
          />
        </el-form-item>
        <el-form-item label="是否过滤">
          <el-switch
            v-model="settingsForm.filterEmptyDetails"
            inline-prompt
            active-text="开启"
            inactive-text="关闭"
          />
        </el-form-item>
        <el-form-item label="接口端口">
          <div class="port-status-row">
            <el-input
              v-model="settingsForm.envApiPort"
              placeholder="例如 50213"
            />
            <span class="status-text" :class="`status-${envApiStatus}`">
              {{ envApiStatusLabel }}
            </span>
          </div>
        </el-form-item>
        <el-form-item label="启动模式">
          <el-radio-group v-model="settingsForm.rpaStartMode">
            <el-radio-button value="headed">有头</el-radio-button>
            <el-radio-button value="headless">无头</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="任务完成">
          <el-radio-group v-model="settingsForm.rpaFinishAction">
            <el-radio-button value="keep">保留</el-radio-button>
            <el-radio-button value="close">关闭</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="AI 开关">
          <el-switch
            v-model="settingsForm.aiEnabled"
            inline-prompt
            active-text="开启"
            inactive-text="关闭"
          />
        </el-form-item>
        <el-form-item label="AI 地址">
          <el-input
            v-model="settingsForm.aiBaseUrl"
            placeholder="例如 https://api.example.com"
          />
        </el-form-item>
        <el-form-item label="AI Key">
          <el-input
            v-model="settingsForm.aiApiKey"
            type="password"
            show-password
          />
        </el-form-item>
        <el-form-item label="AI 模型">
          <el-input
            v-model="settingsForm.aiModel"
            placeholder="例如 gpt-4.1-mini"
          />
        </el-form-item>
        <el-form-item label="Webhook 开关">
          <el-switch
            v-model="settingsForm.webhookEnabled"
            inline-prompt
            active-text="开启"
            inactive-text="关闭"
          />
        </el-form-item>
        <el-form-item label="Webhook 地址">
          <el-input
            v-model="settingsForm.webhookUrl"
            placeholder="例如 https://hooks.example.com/xxx"
          />
        </el-form-item>
        <el-form-item label="Webhook 密钥">
          <el-input
            v-model="settingsForm.webhookSecret"
            type="password"
            show-password
          />
        </el-form-item>
        <el-form-item label="发布方式">
          <el-radio-group v-model="settingsForm.publishMode">
            <el-radio-button value="auto">自动发布</el-radio-button>
            <el-radio-button value="manual">手动发布</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="下载目录">
          <div class="path-display">
            <el-input v-model="settingsForm.downloadDir" readonly />
            <el-button
              type="primary"
              :icon="FolderOpened"
              @click="openPath(settingsForm.downloadDir)"
            >
              打开目录
            </el-button>
          </div>
        </el-form-item>
        <el-form-item label="日志路径">
          <div class="path-display">
            <el-input v-model="settingsForm.logPath" readonly />
            <el-button
              type="primary"
              :icon="Document"
              @click="openPath(settingsForm.logPath)"
            >
              查看日志
            </el-button>
          </div>
        </el-form-item>
      </el-form>
    </el-scrollbar>
  </div>
</template>

<style scoped lang="scss">
.advanced-tab {
  height: 100%;
}

.advanced-scroll {
  height: 100%;
  padding-right: 4px;
}

.settings-form {
  padding-right: 8px;
}

.settings-form :deep(.el-form-item__label) {
  white-space: nowrap;
}
</style>
