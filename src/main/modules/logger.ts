import log from "electron-log";
import { app } from "electron";
import { join } from "path";

// 配置日志文件路径
log.transports.file.resolvePathFn = () =>
  join(app.getPath("userData"), "logs/main.log");

// 设置日志格式
// 注意：electron-log v5 可能需要对 console 和 file 分别设置
const logFormat = "[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}] {text}";
log.transports.file.format = logFormat;
log.transports.console.format = logFormat;

// 导出日志对象
export default log;
