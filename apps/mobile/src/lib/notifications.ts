export interface RoutineNotificationResult {
  delivered: boolean;
  channel: "tauri" | "web" | "preview";
  message: string;
}

export async function sendRoutineReminderTest(
  title: string,
  body: string
): Promise<RoutineNotificationResult> {
  const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

  if (isTauri) {
    try {
      const { isPermissionGranted, requestPermission, sendNotification } = await import(
        "@tauri-apps/plugin-notification"
      );

      let granted = await isPermissionGranted();
      if (!granted) {
        const permission = await requestPermission();
        granted = permission === "granted";
      }

      if (!granted) {
        return {
          delivered: false,
          channel: "tauri",
          message: "Notification permission was not granted.",
        };
      }

      sendNotification({ title, body });
      return {
        delivered: true,
        channel: "tauri",
        message: "Native STOA reminder notification dispatched.",
      };
    } catch {
      return {
        delivered: false,
        channel: "tauri",
        message: "Native notification plugin unavailable.",
      };
    }
  }

  if (typeof window !== "undefined" && "Notification" in window) {
    try {
      let permission = window.Notification.permission;
      if (permission === "default") {
        permission = await window.Notification.requestPermission();
      }
      if (permission === "granted") {
        new window.Notification(title, { body });
        return {
          delivered: true,
          channel: "web",
          message: "Browser reminder notification dispatched.",
        };
      }
    } catch {
      // Fallback to preview message below
    }
  }

  return {
    delivered: true,
    channel: "preview",
    message: `Preview reminder ready: ${title} — ${body}`,
  };
}
