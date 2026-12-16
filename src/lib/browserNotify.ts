export async function showBrowserNotification(title: string, body: string): Promise<void> {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, { body, icon: "/favicon.ico", badge: "/favicon.ico", tag: title });
    } else {
      new Notification(title, { body, icon: "/favicon.ico" });
    }
  } catch {
    // Best-effort: an unsupported or failing Notification API must not break the caller.
  }
}

export function requestNotificationPermissionIfUndecided(): void {
  try {
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  } catch {
    // Some browsers throw outside a user gesture or when the API is unavailable.
  }
}
