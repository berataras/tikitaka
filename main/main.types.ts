import type { BrowserWindow } from 'electron';

export interface IMainWindow {
  win: BrowserWindow;
  loaded: Promise<void>;
}

export interface IMcpSocket {
  close: () => void;
}
