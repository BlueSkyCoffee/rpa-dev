// 导入 Electron 的对话框模块，用于打开文件保存窗口
import { dialog } from "electron";
// 导入文件系统模块
import * as fs from "fs";
// 导入 xlsx 库，用于处理 Excel 和 CSV 导出
import * as XLSX from "xlsx";
// 导入自定义日志模块
import log from "./logger";
import { type ExportFormat, type ExportRow } from "../types/export";

/**
 * 将数据导出到本地文件，支持多种格式
 * @param data 需要导出的行数据数组
 * @param format 导出的目标格式: 'txt' | 'json' | 'excel' | 'csv'
 * @returns 是否导出成功
 */
export async function exportData(
  data: ExportRow[],
  format: ExportFormat,
): Promise<boolean> {
  try {
    // 根据格式设置对话框的过滤器
    const filters = [
      {
        name: format.toUpperCase(),
        extensions: [format === "excel" ? "xlsx" : format],
      },
    ];

    // 弹出系统保存文件对话框
    const { filePath } = await dialog.showSaveDialog({
      title: "导出结果",
      // 设置默认文件名，包含时间戳
      defaultPath: `export_${new Date().getTime()}.${format === "excel" ? "xlsx" : format}`,
      filters,
    });

    // 如果用户取消了保存对话框，直接返回
    if (!filePath) return false;

    // 记录导出操作日志
    log.info(`正在导出数据到: ${filePath}, 格式: ${format}`);

    // 清洗数据的辅助函数：去除 HTML 标签，处理空值
    const clean = (str: unknown): string => {
      if (str === null || str === undefined) return "";
      return String(str)
        .replace(/<[^>]+>/g, "")
        .trim();
    };

    // 处理 JSON 格式导出
    if (format === "json") {
      // 对数据进行清洗
      const cleanedData = data.map((item) => ({
        ...item,
        query_ip: clean(item.query_ip),
        account_host: clean(item.account_host),
        account_port: clean(item.account_port),
        account_user: clean(item.account_user),
        account_pass: clean(item.account_pass),
        bridge_host: clean(item.bridge_host),
        bridge_port: clean(item.bridge_port),
        bridge_user: clean(item.bridge_user),
        bridge_pass: clean(item.bridge_pass),
        created_at: clean(item.created_at),
      }));
      fs.writeFileSync(filePath, JSON.stringify(cleanedData, null, 2), "utf-8");
    }
    // 处理 TXT 格式导出
    else if (format === "txt") {
      // 遍历数据，拼接成易读的文本格式
      const content = data
        .map((item) => {
          const queryIp = clean(item.query_ip);
          const account = `${clean(item.account_host)}:${clean(item.account_port)}:${clean(item.account_user)}:${clean(item.account_pass)}`;
          const bridge = `${clean(item.bridge_host)}:${clean(item.bridge_port)}:${clean(item.bridge_user)}:${clean(item.bridge_pass)}`;
          return `IP: ${queryIp}\n账密: ${account}\n上桥: ${bridge}\n-------------------`;
        })
        .join("\n");
      // 写入文本文件
      fs.writeFileSync(filePath, content, "utf-8");
    }
    // 处理 CSV 或 Excel 格式导出
    else if (format === "csv" || format === "excel") {
      // 准备用于表格导出的数据，映射字段名为中文表头
      const sheetData = data.map((item) => ({
        查询IP: clean(item.query_ip),
        账号主机: clean(item.account_host),
        账号端口: clean(item.account_port),
        账号用户: clean(item.account_user),
        账号密码: clean(item.account_pass),
        上桥主机: clean(item.bridge_host),
        上桥端口: clean(item.bridge_port),
        上桥用户: clean(item.bridge_user),
        上桥密码: clean(item.bridge_pass),
        创建时间: clean(item.created_at),
      }));

      // 创建新的工作簿
      const wb = XLSX.utils.book_new();
      // 将 JSON 数据转换为工作表
      const ws = XLSX.utils.json_to_sheet(sheetData);
      // 将工作表添加到工作簿中
      XLSX.utils.book_append_sheet(wb, ws, "Results");

      // 如果是 Excel 格式，使用 buffer 写入以避免路径问题
      if (format === "excel") {
        const buffer = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
        fs.writeFileSync(filePath, buffer);
      }
      // 如果是 CSV 格式，先转为 CSV 字符串再写入
      else {
        const csvContent = XLSX.utils.sheet_to_csv(ws);
        fs.writeFileSync(filePath, csvContent, "utf-8");
      }
    }

    // 记录成功日志
    log.info("导出成功");
    return true;
  } catch (error: unknown) {
    // 记录并抛出导出过程中的错误
    const message = error instanceof Error ? error.message : String(error);
    log.error("导出失败:", message);
    throw error;
  }
}
