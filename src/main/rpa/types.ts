import type { Browser, BrowserContext, Locator, Page } from "playwright-core";

export type RpaStep = {
  type: string;
  config: Record<string, unknown>;
};

export type RpaRunOptions = {
  artifactsDir?: string;
};

export type RpaContext = {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  vars: Record<string, unknown>;
  elements: Record<string, Locator>;
  activeElement?: Locator;
  breakLoop: boolean;
  options: RpaRunOptions;
  excelFiles: Map<string, string>;
};

export type RpaRunResult = {
  success: boolean;
  message: string;
};
