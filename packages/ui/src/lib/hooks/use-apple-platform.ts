import { useEffect, useState } from "react";

/**
 * Whether the keyboard is an Apple one (Cmd rather than Ctrl). Reads the platform after mount, so
 * the server render and the first paint agree on the Ctrl fallback.
 */
export function useIsApplePlatform() {
  const [apple, setApple] = useState(false);

  useEffect(() => {
    const platform = (navigator as Navigator & { userAgentData?: { platform: string } }).userAgentData?.platform ?? navigator.userAgent;
    setApple(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);

  return apple;
}
