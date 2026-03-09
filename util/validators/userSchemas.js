import { z } from "zod";

/**
 * Update own profile
 */
export const updateProfileSchema = z.object({
  body: z
    .object({
      name: z.string().min(1).optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
});

/**
 * Admin toggle user status
 */
export const toggleUserStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, "Invalid user id"),
  }),

  query: z.object({
    active: z.enum(["true", "false"]),
  }),
});
