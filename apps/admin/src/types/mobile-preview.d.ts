declare module "@stoa-mobile-app" {
  import type { ComponentType } from "react";
  export interface StoaMobileAppProps {
    previewMode?: boolean;
    showWelcomePreview?: boolean;
    onCloseWelcomePreview?: () => void;
  }
  export const App: ComponentType<StoaMobileAppProps>;
  export default App;
}

declare module "@stoa-mobile-preview-overlay" {
  export interface PreviewStagedChange {
    id: number;
    entityType: string;
    action: string;
    targetId: number | null;
    summary: string;
    payload: Record<string, unknown> | null;
  }
  export function setPreviewStagedChanges(changes: PreviewStagedChange[]): void;
}
