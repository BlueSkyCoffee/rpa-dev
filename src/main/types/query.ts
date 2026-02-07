export type QueryResult = {
  query_ip: string;
  success: boolean;
  error?: string;
  account_host?: string;
  account_port?: string;
  account_user?: string;
  account_pass?: string;
  bridge_host?: string;
  bridge_port?: string;
  bridge_user?: string;
  bridge_pass?: string;
};

export type AccountInfo = {
  host: string;
  port: string;
  user: string;
  pass: string;
};

export type ApiStatusResponse = {
  code?: number;
  msg?: string;
};

export type EnvListItem = {
  shopId?: string;
  serial?: number;
  groupId?: string;
  accountName?: string;
};

export type EnvDetailItem = {
  browserid?: string;
  name?: string;
  notes?: string;
  label?: { name?: string }[];
  accounts?: { groupName?: string };
};

export type EnvRow = {
  shopId: string;
  serial: number | null;
  name: string;
  notes: string;
  groupName: string;
  labels: string;
};

export type EnvActionResult = {
  accountId: string;
  code: number;
  msg: string;
  debuggingPort?: string;
  webdriver?: string;
  selenium?: string;
  puppeteer?: string;
};

export type EnvBatchResult = {
  results: EnvActionResult[];
};
