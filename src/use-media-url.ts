import { useEffect, useState } from "react";

/**
 * A URL for a stored picture or video. This hook owns the object URL and releases it when the
 * source changes or the component goes away. A source that is already a URL passes through.
 */
export function useMediaUrl(source: string | Blob | undefined) {
  const [created, setCreated] = useState<{ source: Blob; url: string }>();
  useEffect(() => {
    if (!(source instanceof Blob)) return undefined;
    const url = URL.createObjectURL(source);
    // Only an effect can pair creating the URL with releasing it.
    // oxlint-disable-next-line react/set-state-in-effect
    setCreated({ source, url });
    return () => {
      URL.revokeObjectURL(url);
      // A cancelled retry can bring the very same Blob back.
      setCreated(undefined);
    };
  }, [source]);
  if (typeof source === "string") return source;
  // Until the effect has run for a new source, the state still holds the released URL.
  return created?.source === source ? created?.url : undefined;
}
