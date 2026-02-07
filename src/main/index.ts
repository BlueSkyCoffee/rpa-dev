import { app, BrowserWindow } from "electron";
import { electronApp, optimizer } from "@electron-toolkit/utils";
import { createWindow, getMainWindow } from "./app/window";
import { createTray, shouldQuit } from "./app/tray";
import { registerIpcHandlers } from "./bridge/ipc";

const attachCloseHandler = (window: BrowserWindow): void => {
  window.on("close", (event) => {
    if (!shouldQuit()) {
      event.preventDefault();
      window.hide();
    }
  });
};

app.whenReady().then(() => {
  electronApp.setAppUserModelId("com.electron");

  app.on("browser-window-created", (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  registerIpcHandlers();

  const mainWindow = createWindow();
  attachCloseHandler(mainWindow);
  createTray(mainWindow);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const nextWindow = createWindow();
      attachCloseHandler(nextWindow);
    } else if (!getMainWindow()) {
      const nextWindow = createWindow();
      attachCloseHandler(nextWindow);
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
