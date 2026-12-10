import type { HTMLAttributes, ReactElement, ReactNode } from "react";

export interface BrandIconsItem {
  /** Display name. Also used as the accessible label when `showNames` is false. */
  name: string;
  /** Any React node, usually an inline SVG. Colored with `currentColor`. */
  icon?: ReactNode;
  /**
   * Your own logo file: a URL, or an imported image object with a `src` (Next.js static imports work).
   * Shown in gray, colored on hover. Ignored when `icon` is set.
   */
  image?: string | { src: string };
  /**
   * Link target. Only http(s), mailto, relative paths and #anchors are rendered as links.
   * http(s) links open in a new tab; the others stay in the same tab.
   */
  url?: string;
}

export type BrandIconsTheme = "dark" | "light" | "auto" | "transparent";
export type BrandIconsVariant = "grid" | "marquee";

export interface BrandIconsProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
  items: BrandIconsItem[];
  /** Default: "dark". "auto" follows the OS color scheme, "transparent" inherits your page colors. */
  theme?: BrandIconsTheme;
  /** "grid" (default) or an infinite scrolling "marquee". */
  variant?: BrandIconsVariant;
  /** Columns on desktop, 1 to 8 (grid only). Default: 6. */
  columns?: number;
  /** Icon size in px, 8 to 128. Default: 24. */
  size?: number;
  /**
   * `"cover"`: the logo with its name (default). `"icon"`: the logo only.
   * Icon-only items keep an accessible name.
   */
  display?: "cover" | "icon";
  /** Transparent background in any theme (the theme still sets the logo colors). Default: false. */
  transparent?: boolean;
  /** Older way to ask for icons only. `display` takes priority when both are set. */
  showNames?: boolean;
  /** Top and bottom border lines. Default: true. */
  bordered?: boolean;
  /** Seconds for one full marquee loop, 5 to 600. Default: 40. */
  speed?: number;
  /** Space between marquee items in px, 8 to 200. Default: 56. Same as the `--bi-gap` CSS variable. */
  gap?: number;
  /**
   * Pause the marquee while a mouse hovers over it. Default: true.
   * Keyboard focus always pauses it, and touch screens never do.
   */
  pauseOnHover?: boolean;
  /** Scroll the marquee in the other direction. */
  reverse?: boolean;
}

export declare function BrandIcons(props: BrandIconsProps): ReactElement | null;
export default BrandIcons;
