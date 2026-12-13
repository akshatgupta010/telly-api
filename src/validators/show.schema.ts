import { z } from "zod";

const showText = z.string().trim().min(1).refine(
  (value) => Array.from(value).length <= 255,
  "Must be at most 255 characters",
).refine((value) => !value.includes('\0'), "Must not contain a null character");

export const showIdSchema = z.string().regex(/^\d+$/).transform(Number)
  .pipe(z.number().int().min(1).max(2_147_483_647));

export const listShowsSchema = z.object({
  genre: showText.optional(),
  limit: z.string().regex(/^\d+$/).transform(Number)
    .pipe(z.number().int().min(1).max(100)).optional(),
  after: showIdSchema.optional(),
});

const shape = {
  name: showText,
  channel: showText,
  genre: showText,
  rating: z.number().int().min(1).max(5),
  explicit: z.boolean(),
};

export const createShowSchema = z.object(shape).strict();
export type ShowInput = z.infer<typeof createShowSchema>;
export type Show = ShowInput & { id: number };

export const updateShowSchema = z
  .object(shape)
  .partial()
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one field is required",
  });
