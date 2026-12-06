declare module "@stoa-mobile-app" {
  import type { ComponentType } from "react";
  export interface StoaMobileAppProps {
    previewMode?: boolean;
  }
  export const App: ComponentType<StoaMobileAppProps>;
  export default App;
}
