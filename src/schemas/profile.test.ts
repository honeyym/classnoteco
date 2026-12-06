import { describe, expect, it } from "vitest";
import { MAX_PROFILE_PHOTO_SIZE, profileSchema, validateProfilePhoto } from "./profile";

const validProfile = {
  name: "Honey Muhumed",
  major: "Accounting",
  year: "Junior",
  linkedin_url: "",
};

describe("student profile rules", () => {
  it.each(["Freshman", "Sophomore", "Junior", "Senior"])("accepts %s as a class year", (year) => {
    expect(profileSchema.safeParse({ ...validProfile, year }).success).toBe(true);
  });

  it("rejects a class year outside Freshman through Senior", () => {
    expect(profileSchema.safeParse({ ...validProfile, year: "Graduate" }).success).toBe(false);
  });

  it("allows LinkedIn to be empty", () => {
    expect(profileSchema.parse(validProfile).linkedin_url).toBeNull();
  });

  it("allows the minor to be omitted or blank", () => {
    expect(profileSchema.parse(validProfile).minor).toBeNull();
    expect(profileSchema.parse({ ...validProfile, minor: "  " }).minor).toBeNull();
  });

  it("trims a supplied minor", () => {
    expect(profileSchema.parse({ ...validProfile, minor: " Economics " }).minor).toBe("Economics");
  });

  it("limits the minor to 100 characters", () => {
    expect(profileSchema.safeParse({ ...validProfile, minor: "a".repeat(100) }).success).toBe(true);
    expect(profileSchema.safeParse({ ...validProfile, minor: "a".repeat(101) }).success).toBe(false);
  });

  it("rejects a non-LinkedIn URL", () => {
    expect(
      profileSchema.safeParse({ ...validProfile, linkedin_url: "https://example.com/in/student" }).success
    ).toBe(false);
  });

  it("rejects profile photos larger than 5 MB", () => {
    const file = new File([new Uint8Array(MAX_PROFILE_PHOTO_SIZE + 1)], "photo.png", { type: "image/png" });
    expect(validateProfilePhoto(file)).toBe("Profile photos must be 5 MB or smaller");
  });

  it("rejects unsupported profile photo formats", () => {
    const file = new File(["image"], "photo.gif", { type: "image/gif" });
    expect(validateProfilePhoto(file)).toBe("Choose a JPG, PNG, or WebP image");
  });
});
