import { z } from "zod";

export const PROFILE_YEARS = ["Freshman", "Sophomore", "Junior", "Senior"] as const;
export const MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024;
export const ACCEPTED_PROFILE_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function isLinkedInUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "linkedin.com" || url.hostname === "www.linkedin.com");
  } catch {
    return false;
  }
}

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100, "Name must be 100 characters or fewer"),
  major: z.string().trim().min(1, "Enter your major").max(100, "Major must be 100 characters or fewer"),
  minor: z.string().trim().max(100, "Minor must be 100 characters or fewer").optional().transform((value) => value || null),
  year: z.enum(PROFILE_YEARS, { message: "Choose Freshman, Sophomore, Junior, or Senior" }),
  linkedin_url: z
    .string()
    .trim()
    .max(300, "LinkedIn URL is too long")
    .refine(isLinkedInUrl, "Enter a valid https://linkedin.com profile URL")
    .transform((value) => value || null),
});

export function validateProfilePhoto(file: File) {
  if (!ACCEPTED_PROFILE_PHOTO_TYPES.includes(file.type)) {
    return "Choose a JPG, PNG, or WebP image";
  }
  if (file.size > MAX_PROFILE_PHOTO_SIZE) {
    return "Profile photos must be 5 MB or smaller";
  }
  return null;
}
