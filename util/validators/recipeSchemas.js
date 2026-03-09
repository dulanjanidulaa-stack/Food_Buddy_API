import { z } from "zod";

/**
 * ============================
 * CREATE recipe (multipart-safe)
 * ============================
 */
export const createRecipeSchema = z.object({
  body: z.object({
    title: z.string().min(1, "Title is required"),

    description: z.string().optional(),

    cook_time_minutes: z.string().regex(/^\d+$/, "Cook time must be a number"),

    category_id: z.string().regex(/^\d+$/, "Category ID must be a number"),

    ingredients: z.string().min(1, "Ingredients are required"),

    steps: z.string().min(1, "Steps are required"),
  }),
});

/**
 * ============================
 * UPDATE recipe (multipart-safe)
 * ============================
 */
export const updateRecipeSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, "Invalid recipe ID"),
  }),

  body: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),

      cook_time_minutes: z
        .string()
        .regex(/^\d+$/, "Cook time must be a number")
        .optional(),

      category_id: z
        .string()
        .regex(/^\d+$/, "Category ID must be a number")
        .optional(),

      ingredients: z.string().optional(),
      steps: z.string().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});
