// The page's base URL. Page paths are relative to it, and it ends in `/`: a path with a leading slash resolves to the filesystem root.
export const site = new URL('./', import.meta.url).href;
