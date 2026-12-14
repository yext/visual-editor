import { ReactNode, useEffect } from "react";
import { loadMapboxRuntime } from "../../utils/mapboxRuntime.ts";

/**
 * For use in Puck's iframe override. Loads the Mapbox script and stylesheet into the iframe document.
 */
export const loadMapboxIntoIframe = ({
  children,
  document,
}: {
  children: ReactNode;
  document?: Document | undefined;
}) => {
  useEffect(() => {
    if (document) {
      // The locator reports a load failure if the preview contains a map.
      void loadMapboxRuntime(document).catch(() => undefined);
    }
  }, [document]);
  return <>{children}</>;
};
