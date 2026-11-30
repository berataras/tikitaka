import type { TTikitakaApi } from '../../shared/ipc.types';

declare global {
  interface Window {
    tikitaka: TTikitakaApi;
  }
}

export {};
