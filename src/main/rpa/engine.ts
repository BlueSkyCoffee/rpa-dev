import type { Browser, Page } from "playwright-core";
import { chromium } from "playwright-core";
import { basename, join } from "path";
import log from "../modules/logger";
import { appendExcelRows, readExcelRows, type ExcelRow } from "./excel";
import {
  interpolate,
  normalizeTruthy,
  pickRandomInt,
  sleep,
  toNumber,
} from "./utils";
import type { RpaContext, RpaRunOptions, RpaRunResult, RpaStep } from "./types";

const resolveExcelName = (path: string): string => {
  const name = basename(path).replace(/\.[^.]+$/, "");
  return name;
};

const ensurePage = (ctx: RpaContext): Page => {
  if (!ctx.page) {
    throw new Error("RPA 未初始化页面");
  }
  return ctx.page;
};

const resolveLocator = (
  ctx: RpaContext,
  selector?: string,
  elementKey?: string,
): ReturnType<Page["locator"]> | undefined => {
  if (elementKey && ctx.elements[elementKey]) return ctx.elements[elementKey];
  if (selector) return ctx.page.locator(selector);
  if (ctx.activeElement) return ctx.activeElement;
  return undefined;
};

const parseKeyCombo = (combo: string): string => {
  const parts = combo.split("+").map((part) => part.trim());
  return parts
    .map((part) => {
      if (part === "ControlLeft" || part === "ControlRight") return "Control";
      if (part.startsWith("Key")) return part.replace("Key", "");
      if (part === "AltLeft" || part === "AltRight") return "Alt";
      if (part === "ShiftLeft" || part === "ShiftRight") return "Shift";
      if (part === "MetaLeft" || part === "MetaRight") return "Meta";
      return part;
    })
    .join("+");
};

const evalScript = async (
  ctx: RpaContext,
  content: string,
  params: string[] = [],
  args: unknown[] = [],
): Promise<unknown> => {
  const trimmed = content.trim();
  const needsDom =
    trimmed.includes("document") ||
    trimmed.includes("window") ||
    trimmed.includes("location") ||
    trimmed.includes("navigator");

  if (needsDom) {
    const page = ensurePage(ctx);
    return await page.evaluate(new Function(...params, trimmed) as () => unknown, ...args);
  }

  const fn = new Function(...params, trimmed) as (...innerArgs: unknown[]) => unknown;
  return fn(...args);
};

const runSteps = async (ctx: RpaContext, steps: RpaStep[]): Promise<void> => {
  for (const step of steps) {
    ctx.breakLoop = false;
    await runStep(ctx, step);
    if (ctx.breakLoop) break;
  }
};

const runStep = async (ctx: RpaContext, step: RpaStep): Promise<void> => {
  const { type, config } = step;

  switch (type) {
    case "waitTime": {
      const timeoutType = String(config.timeoutType || "");
      if (timeoutType === "randomInterval") {
        const min = toNumber(config.timeoutMin, 0);
        const max = toNumber(config.timeoutMax, min);
        const wait = pickRandomInt(min, max);
        await sleep(wait);
        return;
      }
      await sleep(toNumber(config.timeout, 0));
      return;
    }
    case "newPage": {
      const page = await ctx.context.newPage();
      ctx.page = page;
      return;
    }
    case "closeOtherPage": {
      const pages = ctx.context.pages();
      await Promise.all(
        pages
          .filter((p) => p !== ctx.page)
          .map(async (p) => {
            try {
              await p.close();
            } catch (error) {
              log.warn("关闭页面失败:", error);
            }
          }),
      );
      return;
    }
    case "closePage": {
      const current = ctx.page;
      await current.close();
      const next = ctx.context.pages()[0];
      if (next) ctx.page = next;
      return;
    }
    case "gotoUrl": {
      const page = ensurePage(ctx);
      const url = String(config.url || "");
      await page.goto(url, { timeout: toNumber(config.timeout, 30000) });
      return;
    }
    case "waitForSelector": {
      const page = ensurePage(ctx);
      const selector = String(config.selector || "");
      await page.waitForSelector(selector, {
        timeout: toNumber(config.timeout, 30000),
      });
      return;
    }
    case "getElement": {
      const page = ensurePage(ctx);
      const selector = String(config.selector || "");
      const variable = String(config.variable || "");
      if (!variable) return;
      const locator = page.locator(selector).first();
      ctx.elements[variable] = locator;
      try {
        const exists = (await locator.count()) > 0;
        ctx.vars[variable] = exists;
      } catch {
        ctx.vars[variable] = false;
      }
      return;
    }
    case "passingElement": {
      const selectorType = String(config.selectorType || "");
      const elementKey = selectorType === "element" ? String(config.element || "") : "";
      const selector = selectorType === "selector" ? String(config.selector || "") : "";
      const locator = resolveLocator(ctx, selector, elementKey);
      if (locator) ctx.activeElement = locator;
      return;
    }
    case "click": {
      const selectorType = String(config.selectorType || "");
      const elementKey = selectorType === "element" ? String(config.element || "") : "";
      const selector = selectorType === "selector" ? String(config.selector || "") : "";
      const locator = resolveLocator(ctx, selector, elementKey);
      if (!locator) throw new Error("click 未找到可用元素");
      await locator.click();
      return;
    }
    case "inputContent": {
      const selectorType = String(config.selectorType || "");
      const elementKey = selectorType === "element" ? String(config.element || "") : "";
      const selector = selectorType === "selector" ? String(config.selector || "") : "";
      const locator = resolveLocator(ctx, selector, elementKey);
      if (!locator) throw new Error("inputContent 未找到可用元素");

      const randomContent = String(config.randomContent || "");
      const content = randomContent
        ? interpolate(randomContent, ctx.vars)
        : String(config.content || "");

      try {
        await locator.fill("");
        await locator.type(content, {
          delay: toNumber(config.intervals, 0),
        });
      } catch {
        await locator.click();
        await ctx.page.keyboard.type(content, {
          delay: toNumber(config.intervals, 0),
        });
      }
      return;
    }
    case "keyboard": {
      const page = ensurePage(ctx);
      const key = String(config.type || "");
      if (!key) return;
      await page.keyboard.press(key);
      return;
    }
    case "keyCombination": {
      const page = ensurePage(ctx);
      const combo = String(config.command || "");
      if (!combo) return;
      await page.keyboard.press(parseKeyCombo(combo));
      return;
    }
    case "scrollPage": {
      const page = ensurePage(ctx);
      const position = String(config.position || "");
      if (position === "top") {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
        return;
      }
      if (position === "bottom") {
        await page.evaluate(() =>
          window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }),
        );
        return;
      }
      const distance = toNumber(config.distance, 0);
      await page.mouse.wheel(0, distance || 0);
      return;
    }
    case "mouseMove": {
      const page = ensurePage(ctx);
      await page.mouse.move(toNumber(config.x, 0), toNumber(config.y, 0));
      return;
    }
    case "waitForResponse": {
      const page = ensurePage(ctx);
      const url = String(config.url || "");
      await page.waitForResponse((resp) => resp.url().includes(url), {
        timeout: toNumber(config.timeout, 30000),
      });
      return;
    }
    case "switchPage": {
      const relation = String(config.relation || "");
      const type = String(config.type || "");
      const content = String(config.content || "");
      if (type !== "url") return;
      const pages = ctx.context.pages();
      const match = pages.find((page) => {
        const url = page.url();
        return relation === "contain" ? url.includes(content) : url === content;
      });
      if (match) ctx.page = match;
      return;
    }
    case "useExcel": {
      const path = String(config.path || "");
      const variable = String(config.variable || "");
      if (!path || !variable) return;
      const rows = readExcelRows(path);
      const variableList = (config.variableList || []) as string[];
      const mapped = rows.map((row) => {
        if (!variableList.length) return row;
        const selected: Record<string, unknown> = {};
        for (const key of variableList) {
          selected[key] = row[key] ?? "";
        }
        return selected;
      });
      ctx.vars[variable] = mapped;

      const remark = String(config.remark || "");
      const name = remark || resolveExcelName(path);
      ctx.excelFiles.set(name, path);
      ctx.excelFiles.set(resolveExcelName(path), path);
      return;
    }
    case "exportExcel": {
      const name = String(config.name || "");
      const fields = (config.fields || []) as string[];
      const path =
        (name && ctx.excelFiles.get(name)) ||
        (name && ctx.excelFiles.get(resolveExcelName(name))) ||
        (name ? join(ctx.options.artifactsDir || process.cwd(), `${name}.xlsx`) : "");

      if (!path || !fields.length) return;
      const row: ExcelRow = {};
      for (const field of fields) {
        row[field] = ctx.vars[field] ?? "";
      }
      appendExcelRows(path, [row]);
      return;
    }
    case "javaScript": {
      const params = ((config.params || []) as string[]).filter(Boolean);
      const args = params.map((key) => ctx.vars[key]);
      const content = String(config.content || "");
      const result = await evalScript(ctx, content, params, args);
      const variable = String(config.variable || "");
      if (variable) ctx.vars[variable] = result;
      return;
    }
    case "toJson": {
      const inputKey = String(config.content || "");
      const variable = String(config.variable || "");
      const raw = ctx.vars[inputKey];
      if (!variable) return;
      if (typeof raw === "string") {
        try {
          ctx.vars[variable] = JSON.parse(raw);
        } catch {
          ctx.vars[variable] = [];
        }
      } else {
        ctx.vars[variable] = raw;
      }
      return;
    }
    case "forLists": {
      const listKey = String(config.content || "");
      const children = (config.children || []) as RpaStep[];
      const list = (ctx.vars[listKey] || []) as unknown[];
      const itemVar = String(config.variable || "");
      const indexVar = String(config.variableIndex || "");
      let index = 1;
      for (const item of list) {
        ctx.vars[itemVar] = item;
        if (indexVar) ctx.vars[indexVar] = index;
        await runSteps(ctx, children);
        if (ctx.breakLoop) {
          ctx.breakLoop = false;
          break;
        }
        index += 1;
      }
      return;
    }
    case "forTimes": {
      const times = toNumber(config.times, 0);
      const children = (config.children || []) as RpaStep[];
      const indexVar = String(config.variableIndex || "");
      for (let i = 1; i <= times; i += 1) {
        if (indexVar) ctx.vars[indexVar] = i;
        await runSteps(ctx, children);
        if (ctx.breakLoop) {
          ctx.breakLoop = false;
          break;
        }
      }
      return;
    }
    case "forElements": {
      const selector = String(config.selector || "");
      const children = (config.children || []) as RpaStep[];
      const variable = String(config.variable || "");
      const indexVar = String(config.variableIndex || "");
      const locator = ctx.page.locator(selector);
      const count = await locator.count();
      for (let i = 0; i < count; i += 1) {
        const current = locator.nth(i);
        if (variable) ctx.elements[variable] = current;
        if (indexVar) ctx.vars[indexVar] = i + 1;
        await runSteps(ctx, children);
        if (ctx.breakLoop) {
          ctx.breakLoop = false;
          break;
        }
      }
      return;
    }
    case "breakLoop": {
      ctx.breakLoop = true;
      return;
    }
    case "ifElse": {
      const relation = String(config.relation || "");
      const conditionRaw = String(config.condition || "");
      const condition = interpolate(conditionRaw, ctx.vars);
      const resultRaw = String(config.result || "");
      const result = interpolate(resultRaw, ctx.vars);
      const children = (config.children || []) as RpaStep[];
      const other = (config.other || []) as RpaStep[];

      let pass = false;
      if (relation === "exist") {
        pass = normalizeTruthy(condition);
      } else if (relation === "equal") {
        pass = String(condition) === String(result);
      } else if (relation === "contain") {
        pass = String(condition).includes(String(result));
      }

      if (pass) {
        await runSteps(ctx, children);
      } else {
        await runSteps(ctx, other);
      }
      return;
    }
    default: {
      log.warn(`RPA 未支持的步骤类型: ${type}`);
      return;
    }
  }
};

export const runRpa = async (
  browser: Browser,
  steps: RpaStep[],
  options: RpaRunOptions = {},
): Promise<void> => {
  const context = browser.contexts()[0] ?? (await browser.newContext());
  const page = context.pages()[0] ?? (await context.newPage());
  const ctx: RpaContext = {
    browser,
    context,
    page,
    vars: {},
    elements: {},
    activeElement: undefined,
    breakLoop: false,
    options,
    excelFiles: new Map(),
  };

  await runSteps(ctx, steps);
};

export const runRpaWithCdp = async (
  wsUrl: string,
  steps: RpaStep[],
  options: RpaRunOptions = {},
): Promise<RpaRunResult> => {
  let browser: Browser | null = null;
  try {
    browser = await chromium.connectOverCDP(wsUrl);
    await runRpa(browser, steps, options);
    return { success: true, message: "执行完成" };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    log.error("RPA 执行失败:", message);
    return { success: false, message };
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch (error) {
        log.error("RPA 关闭浏览器失败:", error);
      }
    }
  }
};
