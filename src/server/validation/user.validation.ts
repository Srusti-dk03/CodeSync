import { z } from "zod";

export const updateUserProfileSchema = z.object({
  name: z
    .string()
    .min(1, "Name cannot be empty")
    .max(100, "Name cannot exceed 100 characters")
    .trim()
    .optional(),
  profileImage: z
    .string()
    .url("Profile image must be a valid URL")
    .or(z.string().length(0))
    .optional(),
});

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
