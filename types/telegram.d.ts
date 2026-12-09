export {};

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        initDataUnsafe: { user?: { id: number; first_name: string } };
        ready(): void;
        expand(): void;
        requestWriteAccess(callback?: (granted: boolean) => void): void;
      };
    };
  }
}
