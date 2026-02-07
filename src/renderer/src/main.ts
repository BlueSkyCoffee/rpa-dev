// 导入全局样式文件（包含 SCSS 定制和 Element Plus 样式）
import "./assets/main.scss";

// 导入 Vue 创建函数
import { createApp } from "vue";
// 导入 Element Plus 组件库
import ElementPlus from "element-plus";
// 导入 Element Plus 中文语言包
import zhCn from "element-plus/dist/locale/zh-cn.mjs";
// 导入所有 Element Plus 图标
import * as ElementPlusIconsVue from "@element-plus/icons-vue";
// 导入根组件
import App from "./App.vue";

// 创建 Vue 应用实例
const app = createApp(App);

// 循环注册所有 Element Plus 图标为全局组件
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  // 将图标组件挂载到 app 上，方便在模板中直接使用
  app.component(key, component);
}

// 挂载 Element Plus 插件
app.use(ElementPlus, {
  locale: zhCn,
});
// 将应用挂载到 DOM 中的 #app 节点
app.mount("#app");
