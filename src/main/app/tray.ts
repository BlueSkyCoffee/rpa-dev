import { app, Tray, Menu, nativeImage, BrowserWindow } from "electron";
import icon from "../../../resources/logo.png?asset";

let tray: Tray | null = null;
let isQuitting = false;

export const createTray = (mainWindow: BrowserWindow): Tray => {
  const trayIcon = nativeImage.createFromPath(icon);
  tray = new Tray(trayIcon);
  const contextMenu = Menu.buildFromTemplate([
    { label: "显示主界面", click: () => mainWindow.show() },
    {
      label: "退出",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setToolTip("IP Search");
  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    if (mainWindow.isVisible()) {
      mainWindow.focus();
    } else {
      mainWindow.show();
    }
  });

  return tray;
};

export const shouldQuit = (): boolean => {
  return isQuitting;
};
