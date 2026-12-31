export type LabelTemplateConfig = {
  bin: {
    pattern: string;
    validation: {
      xxx: { min: number; max: number };
      zzzz: { min: number; max: number };
    };
  };
  cart: {
    pattern: string;
    validation: { xxx: { min: number; max: number } };
  };
  cartbin: {
    pattern: string;
    validation: { xxx: { min: number; max: number } };
  };
};

export const DEFAULT_TEMPLATES: LabelTemplateConfig = {
  bin: {
    pattern: "P-01-A-{xxx}-{y}-{zzzz}",
    validation: { xxx: { min: 101, max: 113 }, zzzz: { min: 1000, max: 1999 } },
  },
  cart: {
    pattern: "CRT-MAN1-{xxx}",
    validation: { xxx: { min: 1, max: 999 } },
  },
  cartbin: {
    pattern: "CRT-MAN1-{xxx}-{y}-{z}",
    validation: { xxx: { min: 1, max: 999 } },
  },
};

function clampBound(value: unknown, fallback: number) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(99999, Math.max(0, parsed));
}

function safePattern(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const pattern = value.trim().slice(0, 80);
  if (!pattern || /[<>]/.test(pattern)) return fallback;
  return pattern;
}

export function parseOrgTemplates(raw: unknown): LabelTemplateConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_TEMPLATES;
  const data = raw as Partial<LabelTemplateConfig>;
  const bin = { ...DEFAULT_TEMPLATES.bin, ...data.bin };
  const cart = { ...DEFAULT_TEMPLATES.cart, ...data.cart };
  const cartbin = { ...DEFAULT_TEMPLATES.cartbin, ...data.cartbin };
  return {
    bin: {
      pattern: safePattern(bin.pattern, DEFAULT_TEMPLATES.bin.pattern),
      validation: {
        xxx: {
          min: clampBound(bin.validation?.xxx?.min, DEFAULT_TEMPLATES.bin.validation.xxx.min),
          max: clampBound(bin.validation?.xxx?.max, DEFAULT_TEMPLATES.bin.validation.xxx.max),
        },
        zzzz: {
          min: clampBound(bin.validation?.zzzz?.min, DEFAULT_TEMPLATES.bin.validation.zzzz.min),
          max: clampBound(bin.validation?.zzzz?.max, DEFAULT_TEMPLATES.bin.validation.zzzz.max),
        },
      },
    },
    cart: {
      pattern: safePattern(cart.pattern, DEFAULT_TEMPLATES.cart.pattern),
      validation: {
        xxx: {
          min: clampBound(cart.validation?.xxx?.min, DEFAULT_TEMPLATES.cart.validation.xxx.min),
          max: clampBound(cart.validation?.xxx?.max, DEFAULT_TEMPLATES.cart.validation.xxx.max),
        },
      },
    },
    cartbin: {
      pattern: safePattern(cartbin.pattern, DEFAULT_TEMPLATES.cartbin.pattern),
      validation: {
        xxx: {
          min: clampBound(cartbin.validation?.xxx?.min, DEFAULT_TEMPLATES.cartbin.validation.xxx.min),
          max: clampBound(cartbin.validation?.xxx?.max, DEFAULT_TEMPLATES.cartbin.validation.xxx.max),
        },
      },
    },
  };
}

export function applyPattern(
  pattern: string,
  values: Record<string, string | number>,
): string {
  return pattern.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}
