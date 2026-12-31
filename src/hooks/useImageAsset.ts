import { useEffect, useState } from "react";
export type ImageAsset = {
  status: "loading" | "ready" | "error" | "empty";
  image: HTMLImageElement | null;
  url: string | null;
};
export function useImageAsset(url: string | null): ImageAsset {
  const [asset, set] = useState<ImageAsset>({
    status: "empty",
    image: null,
    url: null,
  });
  useEffect(() => {
    if (!url) return;
    let active = true;
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (active) set({ status: "ready", image, url });
    };
    image.onerror = () => {
      if (active) set({ status: "error", image: null, url });
    };
    image.src = url;
    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [url]);
  return asset.url === url
    ? asset
    : { status: url ? "loading" : "empty", image: null, url };
}
