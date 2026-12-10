import type { BrandIconsItem } from "./index.js";

/** Every available Simple Icons slug. */
export declare const brandKeys: readonly string[];

/** "Next.js" -> "nextdotjs", "C++" -> "cplusplus". */
export declare function normalizeKey(input: string): string;

export declare function hasBrand(key: string): boolean;

/** Search by name or slug. Returns slugs, best match first. */
export declare function searchBrands(query: string, limit?: number): string[];

/** Get one brand as an item. Accepts a slug or a name ("nextdotjs", "Next.js"). Throws when unknown. */
export declare function brand(key: string, overrides?: Partial<BrandIconsItem>): BrandIconsItem;

/** Get several brands at once. Throws when one is unknown. */
export declare function brands(keys: string[]): BrandIconsItem[];
