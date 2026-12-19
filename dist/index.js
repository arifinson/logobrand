import { jsx, jsxs } from "react/jsx-runtime";

const THEMES = new Set(["dark", "light", "auto", "transparent"]);
const VARIANTS = new Set(["grid", "marquee"]);
// Only plain web links are allowed (blocks javascript:, data:, protocol-relative URLs...).
const SAFE_URL = /^(https?:\/\/|mailto:|\/(?!\/)|\.{1,2}\/|[#?])/i;
// Only absolute web links open in a new tab. Anchors, relative paths and mailto: stay in the same tab.
const EXTERNAL_URL = /^https?:\/\//i;
const MIN_MARQUEE_ITEMS = 12; // the strip the `speed` prop was always measured against
const MARQUEE_COVER_WIDTH = 3840; // px that one half of the marquee track should cover (a 4K screen)
const DEFAULT_GAP = 56;
// A grid name longer than this many characters (for example "Mobile Legends: Bang Bang") does not fit beside its icon
// in a normal cell. When any name in the grid is this long, the whole grid stacks every icon over its name, so all
// cells look the same instead of a mix of side-by-side and stacked cells.
const LONG_NAME_LENGTH = 18;

const clamp = (value, min, max, fallback, round) => {
  if (value == null || value === "") return fallback;
  let n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  if (round) n = Math.floor(n);
  return Math.min(max, Math.max(min, n));
};

// `image` is a URL string, or an object with a string `src` (a Next.js static image import).
function imageSource(image) {
  if (typeof image === "string") return image || null;
  if (image && typeof image === "object" && typeof image.src === "string" && image.src) return image.src;
  return null;
}

function Item({ item, showNames, hidden }) {
  const name = String(item && item.name != null ? item.name : "");
  const icon = item && item.icon;
  const image = icon ? null : imageSource(item && item.image);
  const withName = showNames || (!icon && !image);

  let iconEl = null;
  if (icon) {
    iconEl = jsx("span", { className: "bi-icon", "aria-hidden": true, children: icon });
  } else if (image) {
    iconEl = jsx("span", {
      className: "bi-icon",
      "aria-hidden": true,
      children: jsx("img", { src: image, alt: "", loading: "lazy", decoding: "async" }),
    });
  }

  const children = [iconEl, withName ? jsx("span", { className: "bi-name", children: name }) : null];
  const url = item && typeof item.url === "string" ? item.url.trim() : "";

  if (url && SAFE_URL.test(url)) {
    const external = EXTERNAL_URL.test(url);
    return jsxs("a", {
      className: "bi-item",
      href: url,
      target: external ? "_blank" : undefined,
      rel: external ? "noopener noreferrer" : undefined,
      tabIndex: hidden ? -1 : undefined,
      "aria-label": withName ? undefined : name,
      title: withName ? undefined : name,
      children,
    });
  }
  return jsxs("span", {
    className: "bi-item",
    role: withName ? undefined : "img",
    "aria-label": withName ? undefined : name,
    title: withName ? undefined : name,
    children,
  });
}

function List({ items, className, showNames, hidden }) {
  return jsx("ul", {
    className,
    "aria-hidden": hidden ? true : undefined,
    // Safari and VoiceOver drop the list semantics of a list with `list-style: none`.
    role: "list",
    children: items.map((item, i) =>
      jsx("li", { children: jsx(Item, { item, showNames, hidden }) }, `${i}-${item && item.name}`),
    ),
  });
}

export function BrandIcons(props) {
  const {
    items,
    // Not supported. Pulled out so code that passes them does not turn them into a tooltip or an unknown attribute.
    title: _title,
    titleAs: _titleAs,
    theme = "dark",
    variant = "grid",
    display,
    transparent = false,
    columns = 6,
    size = 24,
    showNames = true,
    bordered = true,
    speed = 40,
    gap,
    pauseOnHover = true,
    reverse = false,
    className,
    style,
    ...rest
  } = props || {};

  const list = Array.isArray(items) ? items.filter((item) => item && typeof item === "object") : [];
  if (list.length === 0) return null;

  const safeTheme = THEMES.has(theme) ? theme : "dark";
  const safeVariant = VARIANTS.has(variant) ? variant : "grid";
  const cols = clamp(columns, 1, 8, 6, true);
  const iconSize = clamp(size, 8, 128, 24);
  const loopSeconds = clamp(speed, 5, 600, 40);
  const gapPx = gap == null || gap === "" ? null : clamp(gap, 8, 200, DEFAULT_GAP);
  // `display` wins; `showNames={false}` still works as the older way to ask for icons only.
  const iconOnly = display === "icon" ? true : display === "cover" ? false : showNames === false;

  let reps = 1;
  let seconds = loopSeconds;
  if (safeVariant === "marquee") {
    // Repeat the list until one half of the track is wider than any screen, so the loop never shows a gap.
    // This counts the icon and the gap only, so strips with names are always wider than needed.
    const itemWidth = iconSize + (gapPx == null ? DEFAULT_GAP : gapPx);
    reps = Math.max(1, Math.ceil(MARQUEE_COVER_WIDTH / (list.length * itemWidth)));
    // Keep the scroll speed that `speed` always meant: a loop of at least 12 items in `speed` seconds.
    seconds = (loopSeconds * reps) / Math.max(1, Math.ceil(MIN_MARQUEE_ITEMS / list.length));
  }

  const vars = {
    "--bi-cols": cols,
    "--bi-cols-md": Math.min(cols, 3),
    "--bi-cols-sm": Math.min(cols, 2),
    "--bi-icon": `${iconSize}px`,
    "--bi-speed": `${Math.round(seconds * 100) / 100}s`,
  };
  // Only set when asked, so `--bi-gap` from your own CSS keeps working.
  if (gapPx != null) vars["--bi-gap"] = `${gapPx}px`;

  // Grid only. The marquee keeps every name on one line, so it never needs to stack.
  const stacked =
    safeVariant === "grid" &&
    !iconOnly &&
    list.some((item) => (item.icon || imageSource(item.image)) && String(item.name != null ? item.name : "").length > LONG_NAME_LENGTH);

  let body;
  if (safeVariant === "marquee") {
    const units = [];
    for (let u = 0; u < reps * 2; u++) {
      units.push(
        jsx(List, { items: list, className: "bi-unit", showNames: !iconOnly, hidden: u > 0 }, `unit-${u}`),
      );
    }
    body = jsx("div", { className: "bi-marquee", children: jsx("div", { className: "bi-track", children: units }) });
  } else {
    body = jsx(List, { items: list, className: "bi-list", showNames: !iconOnly, hidden: false });
  }

  return jsx("section", {
    ...rest,
    className: className ? `bi ${className}` : "bi",
    style: { ...vars, ...style },
    "data-theme": safeTheme,
    "data-variant": safeVariant,
    "data-stack": stacked ? "true" : undefined,
    "data-transparent": transparent ? "true" : undefined,
    "data-bordered": bordered === false ? "false" : undefined,
    "data-reverse": reverse ? "true" : undefined,
    "data-pause": pauseOnHover === false ? "false" : undefined,
    children: jsx("div", { className: "bi-wall", children: body }),
  });
}

export default BrandIcons;
