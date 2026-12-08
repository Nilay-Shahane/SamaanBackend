import { z } from "zod";

export const productIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
  }),
});

export const searchProductsSchema = z.object({
  query: z.object({
    search: z
      .string()
      .trim()
      .min(1, "Search query cannot be empty")
      .max(100, "Search query is too long"),
  }),
});
