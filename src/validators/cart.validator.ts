import { z } from "zod";

const productIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"); //Does this string contain exactly 24 hexadecimal characters?(mongoSchema)

export const addToCartSchema = z.object({
  body: z.object({
    productId: productIdSchema,
  }),
});

export const updateCartSchema = z.object({
  body: z.object({
    productId: productIdSchema,

    action: z.enum(["increase", "decrease"], {
      message: "Action must be increase or decrease",
    }),
  }),
});

export const removeFromCartSchema = z.object({
  body: z.object({
    productId: productIdSchema,
  }),
});
