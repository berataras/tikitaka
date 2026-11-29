import type { ITikitakaApi } from '../../shared/ipc.types';

declare global {
  interface Window {
    tikitaka: ITikitakaApi;
  }
}

export {};
