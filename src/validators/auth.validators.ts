import { z } from "zod";

export const signupSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(50, "Name cannot exceed 50 characters"),

    email: z.email("Please provide a valid email address").trim(),

    password: z
      .string()
      .min(6, "Password must contain at least 8 characters")
      .max(72, "Password cannot exceed 72 characters"),
  }),
});
//#TODO check auth beautify frontend

export const loginSchema = z.object({
  body: z.object({
    email: z.email("Please provide a valid email address").trim(),

    password: z.string().min(1, "Password is required"),
  }),
});
