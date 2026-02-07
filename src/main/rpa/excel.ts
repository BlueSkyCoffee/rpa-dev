import * as fs from "fs";
import * as XLSX from "xlsx";

export type ExcelRow = Record<string, unknown>;

export const readExcelRows = (path: string): ExcelRow[] => {
  if (!fs.existsSync(path)) return [];
  const workbook = XLSX.readFile(path);
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json<ExcelRow>(sheet, { defval: "" });
};

export const appendExcelRows = (
  path: string,
  rows: ExcelRow[],
  sheetName = "Sheet1",
): void => {
  let workbook: XLSX.WorkBook;
  if (fs.existsSync(path)) {
    workbook = XLSX.readFile(path);
  } else {
    workbook = XLSX.utils.book_new();
  }

  const existingSheet = workbook.Sheets[sheetName];
  const existingRows = existingSheet
    ? XLSX.utils.sheet_to_json<ExcelRow>(existingSheet, { defval: "" })
    : [];
  const nextRows = [...existingRows, ...rows];
  const nextSheet = XLSX.utils.json_to_sheet(nextRows);

  workbook.Sheets[sheetName] = nextSheet;
  if (!workbook.SheetNames.includes(sheetName)) {
    workbook.SheetNames.push(sheetName);
  }

  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  fs.writeFileSync(path, buffer);
};
