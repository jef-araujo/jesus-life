/** Subpath for the GitHub Pages site. Empty for `npm run dev` and a root build. */
export function siteBasePath(): string {
  const value = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (!value || value === "/") return "";
  const withoutTrailingSlash = value.endsWith("/") ? value.slice(0, -1) : value;
  return withoutTrailingSlash.startsWith("/") ? withoutTrailingSlash : `/${withoutTrailingSlash}`;
}

/** Public file URL, rooted at the site subpath when the Pages build sets one. */
export function publicPath(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${siteBasePath()}${suffix}`;
}
