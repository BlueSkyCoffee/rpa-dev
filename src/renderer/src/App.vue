<script setup lang="ts">
import { ref, onMounted, provide } from "vue";
import EnvTab from "@renderer/components/EnvTab.vue";
import RecordTab from "@renderer/components/RecordTab.vue";
import WorkTab from "@renderer/components/WorkTab.vue";
import AnalysisTab from "@renderer/components/AnalysisTab.vue";
import AdvancedTab from "@renderer/components/AdvancedTab.vue";
import { useSettings, SettingsKey } from "@renderer/composables/useSettings";

const activeTab = ref("environment");
const settingsContext = useSettings();

provide(SettingsKey, settingsContext);

onMounted(async () => {
  await settingsContext.loadSettings();
});
</script>

<template>
  <div class="container">
    <el-tabs v-model="activeTab" type="border-card" class="main-tabs">
      <!-- 环境标签页 -->
      <el-tab-pane label="环境" name="environment">
        <EnvTab />
      </el-tab-pane>

      <!-- 记录标签页 -->
      <el-tab-pane label="记录" name="record">
        <RecordTab :active="activeTab === 'record'" />
      </el-tab-pane>

      <el-tab-pane label="作品" name="work">
        <WorkTab :active="activeTab === 'work'" />
      </el-tab-pane>

      <el-tab-pane label="分析" name="analysis">
        <AnalysisTab :active="activeTab === 'analysis'" />
      </el-tab-pane>

      <!-- 高级标签页 -->
      <el-tab-pane label="高级" name="advanced">
        <AdvancedTab :active="activeTab === 'advanced'" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style lang="scss">
:root {
  /* 浅色模式变量 (默认) */
  --bg-color: #f5f7fa;
  --panel-bg: #ffffff;
  --header-bg: #f0f2f5;
  --border-color: #dcdfe6;
  --text-primary: #303133;
  --text-secondary: #909399;
  --input-bg: #ffffff;
  --input-border: #dcdfe6;
  --hover-bg: #f5f7fa;
  --divider-color: #ebeef5;
  --brand-color: #0033ff;
  --el-color-primary: var(--brand-color); /* Element Plus 主题色覆盖 */
}

body {
  margin: 0;
  padding: 0;
  overflow: hidden;
  font-family:
    "Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB",
    "Microsoft YaHei", "微软雅黑", Arial, sans-serif;
}

/* 表格组件默认/浅色适配 */
.el-table {
  --el-table-tr-bg-color: #fafafa;
  --el-table-striped-bg-color: #ffffff;

  tr,
  .el-table__row {
    background-color: var(--el-table-tr-bg-color);
  }

  .el-table__body tr.el-table__row--striped > td.el-table__cell {
    background-color: var(--el-table-striped-bg-color);
  }

  .el-table__fixed,
  .el-table__fixed-right,
  .el-table__fixed-left {
    background-color: var(--panel-bg) !important;
    .el-table__fixed-body-wrapper {
      background-color: var(--panel-bg) !important;
    }
    td.el-table__cell {
      background-color: inherit;
    }
  }
}

/* 深色模式变量 */
html.dark {
  --bg-color: #0a0a0a;
  --panel-bg: #141414;
  --header-bg: #1d1d1d;
  --border-color: #262626;
  --text-primary: #eee;
  --text-secondary: #aaa;
  --input-bg: #1a1a1a;
  --input-border: #333;
  --hover-bg: #333;
  --divider-color: #333;

  /* Empty 组件深色适配 */
  .el-empty {
    --el-empty-fill-color-0: #1d1d1d;
    --el-empty-fill-color-1: #262626;
    --el-empty-fill-color-2: #2a2a2a;
    --el-empty-fill-color-3: #333;
    --el-empty-fill-color-4: #3a3a3a;
    --el-empty-fill-color-5: #444;
    --el-empty-fill-color-6: #4a4a4a;
    --el-empty-fill-color-7: #555;
    --el-empty-fill-color-8: #5a5a5a;
    --el-empty-fill-color-9: #666;
    --el-empty-description-color: #666;
  }

  /* 分页组件深色适配 */
  .el-pagination {
    --el-pagination-bg-color: #1a1a1a;
    --el-pagination-button-bg-color: #1d1d1d;
    --el-pagination-hover-color: var(--brand-color);
  }

  /* 表格组件深色适配 */
  .el-table {
    --el-table-bg-color: var(--panel-bg);
    --el-table-tr-bg-color: #1f1f1f; /* 奇数行颜色 */
    --el-table-header-bg-color: #1d1d1d;
    --el-table-border-color: #262626;
    --el-table-text-color: #ccc;
    --el-table-row-hover-bg-color: #262626; /* Hover 颜色 */
    --el-table-striped-bg-color: #141414; /* 斑马纹双数行颜色 */

    background-color: var(--panel-bg);

    th.el-table__cell {
      background-color: #1d1d1d;
    }

    tr,
    .el-table__row {
      background-color: var(--el-table-tr-bg-color);
    }

    .el-table__body tr.el-table__row--striped > td.el-table__cell {
      background-color: var(--el-table-striped-bg-color);
    }

    /* 修复表格空数据提示垂直居中问题 */
    .el-table__empty-text {
      line-height: normal; /* 重置默认的 60px 行高 */
    }

    /* 确保固定列背景也适配深色 */
    .el-table__fixed,
    .el-table__fixed-right,
    .el-table__fixed-left {
      background-color: var(--panel-bg) !important;
      .el-table__fixed-body-wrapper {
        background-color: var(--panel-bg) !important;
      }
      td.el-table__cell {
        background-color: inherit; /* 继承自 tr 的背景色，确保斑马纹生效 */
      }
    }
  }

  /* 修复深色模式下只读输入框文字颜色太淡的问题 */
  .el-input__inner[readonly],
  .el-input.is-disabled .el-input__inner {
    color: #e0e0e0 !important;
    background-color: transparent !important; /* 保持与 wrapper 一致 */
    box-shadow: none !important;
    -webkit-text-fill-color: #e0e0e0 !important;
  }

  /* 修复表格复选框深色模式 */
  .el-checkbox__inner {
    background-color: var(--input-bg);
    border-color: var(--input-border);
  }
  .el-checkbox__input.is-checked .el-checkbox__inner,
  .el-checkbox__input.is-indeterminate .el-checkbox__inner {
    background-color: var(--brand-color);
    border-color: var(--brand-color);
  }
}

/* 全局背景适配 */
.container {
  height: 100vh;
  width: 100vw;
  padding: 4px; /* 紧凑布局 */
  background-color: var(--bg-color);
  color: var(--text-primary);
  transition:
    background-color 0.3s,
    color 0.3s;
  overflow: hidden; /* 防止出现滚动条 */
  display: flex;
  flex-direction: column;
}

/* Tabs 样式定制 */
.main-tabs {
  height: 100%;
  border: 1px solid var(--border-color) !important;
  background-color: var(--panel-bg) !important;
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  .el-tabs__header {
    background-color: var(--header-bg) !important;
    border-bottom: 1px solid var(--border-color) !important;
    margin-bottom: 0 !important;
    flex-shrink: 0;
  }

  .el-tabs__item {
    color: var(--text-secondary) !important;
    font-weight: 600;
    font-size: 13px;
    height: 32px; /* 更紧凑 */
    line-height: 32px;

    &.is-active {
      background-color: var(--panel-bg) !important;
      color: var(--brand-color) !important;
      border-right-color: var(--border-color) !important;
      border-left-color: var(--border-color) !important;
    }

    &:hover {
      color: var(--brand-color) !important;
    }
  }

  .el-tabs__content {
    padding: 8px !important; /* 更紧凑 */
    flex-grow: 1;
    overflow: hidden;
    background-color: var(--panel-bg);
  }

  .el-tab-pane {
    height: 100%;
  }
}

/* 标签页通用内容布局 */
.tab-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 按钮组样式 */
.button-group {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
  justify-content: flex-start;

  &.horizontal {
    flex-direction: row;
    align-items: center;
  }

  /* 修复 Element Plus 按钮自带的 margin-left */
  .el-button + .el-button {
    margin-left: 0 !important;
  }

  .theme-btn {
    width: 32px !important;
    height: 32px !important;
    padding: 0 !important;
    border-radius: 4px !important;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

/* 环境标签页布局 */
.env-tab {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
    flex-shrink: 0;
  }

  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .search-input {
    width: 260px;
  }

  .group-select {
    width: 160px;
  }
}

/* 记录标签页布局 */
.record-tab {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
    flex-shrink: 0;

    .search-input {
      width: 250px;
    }
  }
}

.work-tab {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
    flex-shrink: 0;

    .search-input {
      width: 260px;
    }
  }
}

.analysis-tab {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
    flex-shrink: 0;
  }
}

.pagination-container {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
}

/* 日志标签页布局 - 已移除 */

/* 高级设置标签页布局 */
.advanced-tab {
  padding: 10px;
  .settings-form {
    max-width: 500px;

    .el-form-item {
      margin-bottom: 12px;
    }

    .path-display {
      display: flex;
      gap: 8px;
      width: 100%;

      .el-input {
        flex-grow: 1;
      }
    }

    .port-status-row {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;

      .el-input {
        flex-grow: 1;
      }

      .status-text {
        font-size: 12px;
        color: var(--text-secondary);
        white-space: nowrap;
      }

      .status-ok {
        color: #67c23a;
      }

      .status-fail {
        color: #f56c6c;
      }

      .status-checking {
        color: #e6a23c;
      }
    }
  }
}

/* 表格容器通用样式 */
.table-container {
  flex-grow: 1;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--panel-bg);
  display: flex;
  flex-direction: column;
  min-height: 0; /* 关键：允许 flex item 缩小 */
}

/* 按钮样式微调 */
.theme-btn {
  height: 28px; /* 更紧凑 */
  padding: 0 12px;
  border-radius: 4px;
  border: none;
  font-weight: 600;
  font-size: 12px;

  &.icon-only {
    padding: 0 8px;
  }
}

.op-btn {
  border-radius: 0 !important;
  background-color: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  padding: 0 2px !important;
  min-height: auto !important;
  height: auto !important;
  line-height: 1 !important;
  color: var(--brand-color) !important;
}

.op-btn:hover,
.op-btn:focus,
.op-btn:active {
  background-color: transparent !important;
  border-color: transparent !important;
  color: var(--brand-color) !important;
  opacity: 0.85;
}

.op-btn + .op-btn {
  margin-left: 6px !important;
}

.main-btn {
  background: var(--brand-color) !important;
  color: #fff;
  &:hover {
    opacity: 0.9;
  }
}

/* 单元格样式微调 */
.info-cell {
  padding: 2px 0;
  .account-info,
  .bridge-info {
    display: flex;
    align-items: center;
    gap: 4px;
    .label {
      font-size: 12px;
    }
    .code-text {
      font-family: "JetBrains Mono", monospace;
      font-size: 11px;
      color: var(--text-secondary);
      background: var(--input-bg);
      padding: 1px 4px;
      border-radius: 2px;
      border: 1px solid var(--border-color);
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  .cell-divider {
    margin: 2px 0 !important;
    border-top: 1px dashed var(--divider-color) !important;
    .el-icon {
      background-color: var(--panel-bg);
      color: var(--text-secondary);
      font-size: 10px;
    }
  }
}

.mini-code {
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--input-bg);
  padding: 1px 4px;
  border-radius: 2px;
}

/* Tooltip 最大宽度限制 */
.el-tooltip__popper {
  max-width: 300px;
}

/* 修复深色模式输入框和分页 */
html.dark {
  .el-input__wrapper,
  .el-textarea__inner {
    background-color: var(--input-bg) !important;
    box-shadow: 0 0 0 1px var(--input-border) inset !important;
  }

  .el-pagination button,
  .el-pagination li {
    background-color: var(--panel-bg) !important;
  }

  .el-pagination li.is-active {
    background-color: var(--brand-color) !important;
    color: #fff !important;
  }
}

/* 修复深色模式下表格 Hover 颜色 (使用变量后此处可选，但保留以确保 fixed 列也生效) */
html.dark .el-table {
  .el-table__body tr:hover > td.el-table__cell {
    background-color: var(--el-table-row-hover-bg-color) !important;
  }
}

/* 修复分页组件下拉框深色模式 */
html.dark .el-pagination .el-select .el-input__wrapper,
html.dark .el-pagination__sizes .el-input__wrapper {
  background-color: var(--input-bg) !important;
  box-shadow: 0 0 0 1px var(--input-border) inset !important;
}
html.dark .el-pagination .el-select .el-input__inner {
  color: var(--text-primary) !important;
}

/* 新增：简化版详情单元格样式 */
.info-cell-simple {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 0;

  .info-row {
    display: flex;
    align-items: center;
    gap: 8px;

    .code-text {
      font-family: "JetBrains Mono", monospace;
      font-size: 12px;
      color: var(--text-primary);
      background: transparent;
      padding: 0;
      border: none;
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .copy-btn {
      padding: 0;
      height: auto;
      color: var(--text-secondary);
      font-size: 14px;
      &:hover {
        color: var(--brand-color);
      }
    }
  }
}

/* 旋转动画 */
@keyframes rotating {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.refresh-btn.is-loading .el-icon {
  animation: rotating 1.5s linear infinite;
}

/* 强制覆盖深色模式下的 Element Plus 样式 */
html.dark {
  /* Loading 遮罩适配 */
  .el-loading-mask {
    background-color: rgba(0, 0, 0, 0.7) !important;
  }
  .el-loading-spinner .path {
    stroke: var(--brand-color) !important;
  }
  .el-loading-spinner .el-loading-text {
    color: var(--brand-color) !important;
  }

  .el-switch {
    --el-switch-on-color: var(--brand-color);
    --el-switch-off-color: #3a3a3a;
  }

  .el-switch__core {
    background-color: #2a2a2a !important;
    border-color: #3a3a3a !important;
  }

  .el-switch.is-checked .el-switch__core {
    background-color: var(--brand-color) !important;
    border-color: var(--brand-color) !important;
  }

  .el-switch__action {
    background-color: #f2f2f2 !important;
  }

  .el-switch__label {
    color: var(--text-secondary) !important;
  }

  .el-switch__label.is-active {
    color: var(--text-primary) !important;
  }

  .el-select .el-input__wrapper,
  .el-select .el-select__wrapper {
    background-color: var(--input-bg) !important;
    box-shadow: 0 0 0 1px var(--input-border) inset !important;
  }

  .el-select .el-input__inner,
  .el-select .el-select__wrapper .el-select__selected-item {
    color: var(--text-primary) !important;
    -webkit-text-fill-color: var(--text-primary) !important;
  }

  .el-radio-button__inner {
    background-color: var(--panel-bg) !important;
    border-color: var(--border-color) !important;
    color: var(--text-secondary) !important;
  }

  .el-radio-button__inner:hover {
    color: var(--text-primary) !important;
  }

  .el-radio-button.is-active .el-radio-button__inner {
    background-color: var(--brand-color) !important;
    border-color: var(--brand-color) !important;
    color: #fff !important;
    box-shadow: -1px 0 0 0 var(--brand-color) !important;
  }

  .el-message {
    background-color: var(--panel-bg) !important;
    border-color: var(--border-color) !important;
    color: var(--text-primary) !important;
  }

  .el-message__content {
    color: var(--text-primary) !important;
  }

  .el-message__closeBtn {
    color: var(--text-secondary) !important;
  }

  .el-message__closeBtn:hover {
    color: var(--text-primary) !important;
  }

  .el-message .el-icon {
    color: var(--text-primary) !important;
  }

  .el-message--success {
    border-color: #1f4d2b !important;
  }

  .el-message--warning {
    border-color: #6a4b00 !important;
  }

  .el-message--error {
    border-color: #6b2a2a !important;
  }

  .el-message--info {
    border-color: #2b3a55 !important;
  }

  /* 表格头部复选框适配 */
  .el-table th.el-table__cell .el-checkbox__inner {
    background-color: transparent !important;
    border-color: #666 !important;
  }

  .el-table
    th.el-table__cell
    .el-checkbox__input.is-checked
    .el-checkbox__inner,
  .el-table
    th.el-table__cell
    .el-checkbox__input.is-indeterminate
    .el-checkbox__inner {
    background-color: var(--brand-color) !important;
    border-color: var(--brand-color) !important;
    border: none !important;
  }

  /* 分页下拉框弹出菜单适配 */
  .el-select__popper.el-popper {
    background: var(--panel-bg) !important;
    border: 1px solid var(--border-color) !important;
  }

  .el-select-dropdown__item {
    color: var(--text-primary) !important;
  }

  .el-select-dropdown__item.hover,
  .el-select-dropdown__item:hover {
    background-color: var(--hover-bg) !important;
  }

  /* 再次加强分页输入框适配 */
  .el-pagination .el-select .el-input__wrapper,
  .el-pagination .el-select .el-select__wrapper,
  .el-pagination__sizes .el-input__wrapper,
  .el-pagination__sizes .el-select__wrapper {
    background-color: var(--input-bg) !important;
    box-shadow: 0 0 0 1px var(--input-border) inset !important;
  }

  .el-pagination .el-select .el-input__inner,
  .el-pagination .el-select .el-select__wrapper .el-select__selected-item {
    color: var(--text-primary) !important;
  }

  /* 下拉菜单和弹窗全局适配 */
  .el-dropdown-menu,
  .el-popper.is-light,
  .el-popper.is-dark {
    background: var(--panel-bg) !important;
    border-color: var(--border-color) !important;
    color: var(--text-primary) !important;
  }

  .el-dropdown-menu__item,
  .el-dropdown-item {
    color: var(--text-primary) !important;
    &:hover,
    &.is-active,
    &:focus {
      background-color: var(--hover-bg) !important;
      color: var(--brand-color) !important;
    }
    &.is-disabled {
      color: var(--text-secondary) !important;
      opacity: 0.5;
    }
  }

  /* 针对导出菜单的特定类 */
  .custom-dropdown {
    background: var(--panel-bg) !important;
    border-color: var(--border-color) !important;
    .el-dropdown-menu__item {
      color: var(--text-primary) !important;
      &:hover {
        background-color: var(--hover-bg) !important;
      }
    }
  }
}

/* 针对 Select 下拉菜单的全局适配 (放在 html.dark 下) */
html.dark .el-select__popper,
html.dark .el-popper {
  background: var(--panel-bg) !important;
  border: 1px solid var(--border-color) !important;
}

html.dark .el-select-dropdown__item {
  color: var(--text-primary) !important;
}

html.dark .el-select-dropdown__item.hover,
html.dark .el-select-dropdown__item:hover {
  background-color: var(--hover-bg) !important;
}

html.dark .el-popper__arrow::before {
  background: var(--panel-bg) !important;
  border: 1px solid var(--border-color) !important;
}

/* 终极修复：分页下拉框深色模式 */
html.dark .el-pagination .el-select {
  --el-select-input-color: var(--text-primary);
  --el-select-input-focus-border-color: var(--brand-color);
  --el-select-border-color-hover: var(--brand-color);
}

html.dark .el-pagination .el-select .el-input__wrapper {
  background-color: var(--input-bg) !important;
  box-shadow: 0 0 0 1px var(--input-border) inset !important;
}

html.dark .el-pagination .el-select .el-input__inner {
  color: var(--text-primary) !important;
  -webkit-text-fill-color: var(--text-primary) !important;
}

/* 针对下拉菜单本身的修复 */
html.dark .el-select__popper {
  background-color: var(--panel-bg) !important;
  border-color: var(--border-color) !important;
}

html.dark .el-select-dropdown__item {
  color: var(--text-primary) !important;
}

html.dark .el-select-dropdown__item.hover,
html.dark .el-select-dropdown__item:hover {
  background-color: var(--hover-bg) !important;
}
</style>
