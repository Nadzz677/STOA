export async function isPermissionGranted(): Promise<boolean> {
  return false;
}

export async function requestPermission(): Promise<"denied"> {
  return "denied";
}

export async function sendNotification(): Promise<void> {}

export async function cancel(): Promise<void> {}

export async function getPending(): Promise<unknown[]> {
  return [];
}

export const Schedule = {
  every: () => ({}),
};
