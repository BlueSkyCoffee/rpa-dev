import * as fs from "fs";
import { join, resolve } from "path";
import log from "../modules/logger";
import type { RpaStep } from "./types";

export const loadRpaScript = (scriptPath: string): RpaStep[] => {
  const fullPath = resolve(scriptPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`RPA 脚本未找到: ${fullPath}`);
  }
  const raw = fs.readFileSync(fullPath, "utf-8");
  const parsed = JSON.parse(raw) as RpaStep[];
  if (!Array.isArray(parsed)) {
    throw new Error("RPA 脚本格式无效，应为数组");
  }
  return parsed;
};

export const loadDefaultRpaScript = (): RpaStep[] | null => {
  const candidates = [
    resolve(process.cwd(), "RPA.txt"),
    resolve(process.cwd(), "RPA.json"),
    resolve(process.cwd(), "resources", "rpa", "default.json"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      try {
        return loadRpaScript(candidate);
      } catch (error) {
        log.error("读取 RPA 脚本失败:", error);
      }
    }
  }
  return null;
};

export const resolveArtifactsDir = (): string => {
  const base = process.cwd();
  const dir = join(base, "rpa-artifacts");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
