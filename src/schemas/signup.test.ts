import { describe, expect, it } from "vitest";
import { signupSchema } from "./signup";

const signup = { name: "Test Student", password: "secure-passphrase" };

describe("school email sign-up", () => {
  it("accepts a University of St. Thomas school email", () => {
    expect(signupSchema.safeParse({ ...signup, email: "student@stthomas.edu" }).success).toBe(true);
  });

  it("rejects a non-school email with a clear message", () => {
    const result = signupSchema.safeParse({ ...signup, email: "student@gmail.com" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.errors[0]?.message).toBe(
        "Use an email from d.umn.edu, umn.edu, stthomas.edu, or go.minnstate.edu"
      );
    }
  });

  it("rejects a lookalike domain that merely contains a school name", () => {
    expect(signupSchema.safeParse({ ...signup, email: "student@stthomas.edu.example.com" }).success).toBe(false);
  });
});
