import { z } from "zod";

export const updateUserProfileSchema = z.object({
  name: z
    .string()
    .min(1, "Name cannot be empty")
    .max(100, "Name cannot exceed 100 characters")
    .trim()
    .optional(),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username cannot exceed 30 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Username can only contain letters, numbers, underscores, and hyphens"
    )
    .trim()
    .optional(),
  bio: z
    .string()
    .max(200, "Bio cannot exceed 200 characters")
    .trim()
    .optional(),
  profileVisibility: z.enum(["PUBLIC", "PRIVATE"]).optional(),
  githubUrl: z
    .string()
    .url("GitHub URL must be a valid URL")
    .or(z.string().length(0))
    .optional(),
  linkedinUrl: z
    .string()
    .url("LinkedIn URL must be a valid URL")
    .or(z.string().length(0))
    .optional(),
  websiteUrl: z
    .string()
    .url("Website URL must be a valid URL")
    .or(z.string().length(0))
    .optional(),
  profileImage: z
    .string()
    .url("Profile image must be a valid URL")
    .or(z.string().length(0))
    .optional(),
});

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
