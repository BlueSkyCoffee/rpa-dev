// 导入 Electron 的 app 模块，用于获取应用路径
import { app } from "electron";
// 导入 path 模块的 join 函数，用于拼接路径
import { join } from "path";
// 导入自定义的日志模块
import log from "./logger";
import Database, { type RunResult } from "better-sqlite3";
import {
  type QueryRow,
  type WorkRow,
  type WorkViewRow,
  type AccountDailyRow,
} from "../types/db";

// 定义数据库文件的存储路径，通常存放在应用的用户数据目录下
const dbPath = join(app.getPath("userData"), "ip_search.db");

// 实例化数据库对象，指向本地文件
const db = new Database(dbPath);

const emptyResult: RunResult = { changes: 0, lastInsertRowid: 0 };

/**
 * 初始化数据库表结构
 * 如果表不存在则创建，包含 IP、账密信息、上桥信息等字段
 */
const initDb = (): void => {
  try {
    // 检查表结构是否包含 query_ip 字段，如果不是最新结构，则重建表
    // 这里简单处理：为了修复用户反馈的 missing column 错误，我们先尝试添加字段，或者重建表
    // 考虑到开发阶段，直接重建表是最稳妥的修复方式

    // 检查表是否存在
    const tableExists = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='query_results'",
      )
      .get();

    if (tableExists) {
      // 检查列是否存在
      try {
        db.prepare("SELECT query_ip FROM query_results LIMIT 1").get();
      } catch {
        // 列不存在，删除表重建
        log.info("检测到旧的表结构，请删除旧的数据库表...");

        // 程序自动执行删除表操作，会导致旧数据丢失，太危险，建议用户自己手动删除
        // db.exec('DROP TABLE query_results')
      }
    }

    // 执行 SQL 语句创建查询结果表
    db.exec(`
      CREATE TABLE IF NOT EXISTS query_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT, -- 自增主键
        query_ip TEXT NOT NULL,                -- 查询的原始 IP

        rpa_account_id TEXT,
        success INTEGER,
        error TEXT,

        account_host TEXT,                     -- 账密服务器主机名/IP
        account_port TEXT,                     -- 账密服务器端口
        account_user TEXT,                     -- 账密用户名
        account_pass TEXT,                     -- 账密密码

        bridge_host TEXT,                      -- 上桥服务器主机名/IP
        bridge_port TEXT,                      -- 上桥服务器端口
        bridge_user TEXT,                      -- 上桥用户名
        bridge_pass TEXT,                      -- 上桥密码

        created_at DATETIME DEFAULT (datetime('now', 'localtime')) -- 使用当地时间作为默认创建时间
      )
    `);
    const columnRows = db.prepare("PRAGMA table_info(query_results)").all() as {
      name: string;
    }[];
    const columnNames = new Set(columnRows.map((row) => row.name));
    if (!columnNames.has("rpa_account_id")) {
      db.exec("ALTER TABLE query_results ADD COLUMN rpa_account_id TEXT");
    }
    if (!columnNames.has("success")) {
      db.exec("ALTER TABLE query_results ADD COLUMN success INTEGER");
    }
    if (!columnNames.has("error")) {
      db.exec("ALTER TABLE query_results ADD COLUMN error TEXT");
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS works (
        work_id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        image_path TEXT NOT NULL,
        published_at TEXT NOT NULL,
        created_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS work_views (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        work_id TEXT NOT NULL,
        view_date TEXT NOT NULL,
        views INTEGER NOT NULL,
        likes INTEGER NOT NULL,
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        UNIQUE(work_id, view_date)
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS account_daily (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id TEXT NOT NULL,
        account_name TEXT NOT NULL,
        stat_date TEXT NOT NULL,
        follower_count INTEGER NOT NULL,
        like_count INTEGER NOT NULL,
        follow_count INTEGER NOT NULL,
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        UNIQUE(account_id, stat_date)
      )
    `);
    // 打印初始化成功日志
    log.info("数据库初始化成功，路径: " + dbPath);
  } catch (error) {
    // 打印并记录初始化失败的错误
    log.error("数据库初始化失败:", error);
  }
};

// 导出数据库实例和初始化函数
export { db, initDb };

/**
 * 封装数据库常用的增删改查操作
 */
export const dbOps = {
  /**
   * 将查询到的 IP 结果保存到本地数据库
   * @param data 包含 IP 详情的数据对象
   * @returns SQL 执行结果对象
   */
  saveResult: (data: QueryRow): RunResult => {
    // 检查是否存在完全相同的记录
    const exist = db
      .prepare(
        `
      SELECT id FROM query_results
      WHERE query_ip = ?
      AND (account_host = ? OR (account_host IS NULL AND ? IS NULL))
      AND (account_port = ? OR (account_port IS NULL AND ? IS NULL))
      AND (account_user = ? OR (account_user IS NULL AND ? IS NULL))
      AND (account_pass = ? OR (account_pass IS NULL AND ? IS NULL))
      AND (bridge_host = ? OR (bridge_host IS NULL AND ? IS NULL))
      AND (bridge_port = ? OR (bridge_port IS NULL AND ? IS NULL))
      AND (bridge_user = ? OR (bridge_user IS NULL AND ? IS NULL))
      AND (bridge_pass = ? OR (bridge_pass IS NULL AND ? IS NULL))
    `,
      )
      .get(
        data.query_ip,
        data.account_host,
        data.account_host,
        data.account_port,
        data.account_port,
        data.account_user,
        data.account_user,
        data.account_pass,
        data.account_pass,
        data.bridge_host,
        data.bridge_host,
        data.bridge_port,
        data.bridge_port,
        data.bridge_user,
        data.bridge_user,
        data.bridge_pass,
        data.bridge_pass,
      );

    if (exist) {
      log.info(`忽略重复数据: ${data.query_ip}`);
      return emptyResult;
    }

    // 准备插入语句，使用占位符防止 SQL 注入
    const stmt = db.prepare(`
      INSERT INTO query_results (
        query_ip,
        account_host, account_port, account_user, account_pass,
        bridge_host, bridge_port, bridge_user, bridge_pass
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    // 运行插入操作，传入对应参数
    return stmt.run(
      data.query_ip,
      data.account_host,
      data.account_port,
      data.account_user,
      data.account_pass,
      data.bridge_host,
      data.bridge_port,
      data.bridge_user,
      data.bridge_pass,
    );
  },
  saveRpaResult: (data: {
    query_ip: string;
    rpa_account_id: string;
    success: boolean;
    error?: string | null;
  }): RunResult => {
    const stmt = db.prepare(`
      INSERT INTO query_results (
        query_ip,
        rpa_account_id,
        success,
        error
      )
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(
      data.query_ip,
      data.rpa_account_id,
      data.success ? 1 : 0,
      data.error ?? null,
    );
  },

  /**
   * 获取所有历史查询结果，按时间降序排列
   * @returns 结果数组
   */
  getAllResults: (): QueryRow[] => {
    const rows = db
      .prepare("SELECT * FROM query_results ORDER BY created_at DESC")
      .all() as QueryRow[];
    return rows.map((row) => {
      if (row.success === undefined || row.success === null) {
        return row;
      }
      return { ...row, success: row.success === true || row.success === 1 };
    });
  },

  /**
   * 清空所有查询记录
   * @returns SQL 执行结果对象
   */
  clearAll: (): RunResult => {
    return db.prepare("DELETE FROM query_results").run();
  },

  /**
   * 删除指定的查询记录
   * @param ids 待删除记录的 ID 数组
   * @returns SQL 执行结果对象
   */
  deleteResults: (ids: number[]): RunResult => {
    if (!ids || ids.length === 0) return emptyResult;
    const placeholders = ids.map(() => "?").join(",");
    const stmt = db.prepare(
      `DELETE FROM query_results WHERE id IN (${placeholders})`,
    );
    return stmt.run(...ids);
  },
  saveWork: (data: WorkRow): RunResult => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO works (
        work_id,
        title,
        content,
        image_path,
        published_at
      )
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      data.work_id,
      data.title,
      data.content,
      data.image_path,
      data.published_at,
    );
  },
  getWorks: (): WorkRow[] => {
    return db
      .prepare("SELECT * FROM works ORDER BY published_at DESC")
      .all() as WorkRow[];
  },
  deleteWork: (workId: string): RunResult => {
    if (!workId) return emptyResult;
    return db.prepare("DELETE FROM works WHERE work_id = ?").run(workId);
  },
  saveWorkView: (data: WorkViewRow): RunResult => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO work_views (
        work_id,
        view_date,
        views,
        likes
      )
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(data.work_id, data.view_date, data.views, data.likes);
  },
  getWorkViews: (): WorkViewRow[] => {
    return db
      .prepare("SELECT * FROM work_views ORDER BY view_date DESC")
      .all() as WorkViewRow[];
  },
  saveAccountDaily: (data: AccountDailyRow): RunResult => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO account_daily (
        account_id,
        account_name,
        stat_date,
        follower_count,
        like_count,
        follow_count
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      data.account_id,
      data.account_name,
      data.stat_date,
      data.follower_count,
      data.like_count,
      data.follow_count,
    );
  },
  getAccountDaily: (): AccountDailyRow[] => {
    return db
      .prepare("SELECT * FROM account_daily ORDER BY stat_date DESC")
      .all() as AccountDailyRow[];
  },
};
