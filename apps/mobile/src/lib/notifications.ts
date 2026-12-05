export interface RoutineNotificationResult {
  delivered: boolean;
  channel: "tauri" | "web" | "preview";
  message: string;
}

const CHANNEL_ID = "stoa-routines";
const MORNING_NOTIFICATION_ID = 1001;
const EVENING_NOTIFICATION_ID = 1002;

function parseHHMM(value: string): { hour: number; minute: number } {
  const [hStr, mStr] = value.split(":");
  const hour = Math.min(23, Math.max(0, Number(hStr) || 0));
  const minute = Math.min(59, Math.max(0, Number(mStr) || 0));
  return { hour, minute };
}

export async function scheduleDailyReminders(
  morningTime: string,
  eveningTime: string,
  virtue: string
): Promise<void> {
  const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
  if (!isTauri) return;

  try {
    const {
      isPermissionGranted,
      requestPermission,
      createChannel,
      cancel,
      sendNotification,
      Schedule,
      Importance,
    } = await import("@tauri-apps/plugin-notification");

    let granted = await isPermissionGranted();
    if (!granted) {
      const permission = await requestPermission();
      granted = permission === "granted";
    }
    if (!granted) return;

    try {
      await createChannel({
        id: CHANNEL_ID,
        name: "Daily Stoic Routines",
        description: "Morning preparation and evening examination reminders",
        importance: Importance.Default,
      });
    } catch {
      // Channel creation is Android-only; ignore on desktop targets
    }

    try {
      await cancel([MORNING_NOTIFICATION_ID, EVENING_NOTIFICATION_ID]);
    } catch {
      // Ignore if none previously scheduled
    }

    const morning = parseHHMM(morningTime);
    const evening = parseHHMM(eveningTime);

    await sendNotification({
      id: MORNING_NOTIFICATION_ID,
      channelId: CHANNEL_ID,
      title: "STOA • Sunrise Routine",
      body: `Prepare your mind for the day with ${virtue}.`,
      schedule: Schedule.interval({ hour: morning.hour, minute: morning.minute }),
    });

    await sendNotification({
      id: EVENING_NOTIFICATION_ID,
      channelId: CHANNEL_ID,
      title: "STOA • Evening Examination",
      body: "Review what lay within your control today.",
      schedule: Schedule.interval({ hour: evening.hour, minute: evening.minute }),
    });
  } catch {
    // Do not block profile save if native scheduling is unavailable
  }
}

export async function sendRoutineReminderTest(
  title: string,
  body: string
): Promise<RoutineNotificationResult> {
  const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

  if (isTauri) {
    try {
      const {
        isPermissionGranted,
        requestPermission,
        sendNotification,
        createChannel,
        Importance,
      } = await import("@tauri-apps/plugin-notification");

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

      try {
        await createChannel({
          id: CHANNEL_ID,
          name: "Daily Stoic Routines",
          importance: Importance.Default,
        });
      } catch {
        // Desktop platforms do not require channels
      }

      sendNotification({ channelId: CHANNEL_ID, title, body });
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
      return {
        delivered: false,
        channel: "web",
        message: "Browser notification permission was denied.",
      };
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
