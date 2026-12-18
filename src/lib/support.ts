import contact from "../../bot/public-contact.json";

export const supportHandle = "@" + contact.telegram;
export const supportUrl = "https://t.me/" + contact.telegram;

type TelegramWindow = Window & {
  Telegram?: { WebApp?: { openTelegramLink?: (url: string) => void } };
  TelegramWebviewProxy?: { postEvent: (event: string, data: string) => void };
  external: { notify?: (data: string) => void };
};

// Telegram's native bridges also work when the third-party SDK isn't loaded.
export function openSupport(client: Window): boolean {
  const host = client as TelegramWindow;
  try {
    const app = host.Telegram?.WebApp;
    if (app?.openTelegramLink) {
      app.openTelegramLink(supportUrl);
      return true;
    }
    const eventType = "web_app_open_tg_link";
    const eventData = { path_full: "/" + contact.telegram };
    if (host.TelegramWebviewProxy?.postEvent) {
      host.TelegramWebviewProxy.postEvent(eventType, JSON.stringify(eventData));
      return true;
    }
    if (host.external?.notify) {
      host.external.notify(JSON.stringify({ eventType, eventData }));
      return true;
    }
  } catch {
    // Leave the real HTTPS anchor active if the native bridge rejects the call.
  }
  return false;
}
