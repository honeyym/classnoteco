import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Profile from "./Profile";

const { mockMaybeSingle, mockUpsert, mockSavedProfileSingle, mockUpdateUser } = vi.hoisted(() => ({
  mockMaybeSingle: vi.fn(),
  mockUpsert: vi.fn(),
  mockSavedProfileSingle: vi.fn(),
  mockUpdateUser: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => {
  const user = { id: "student-123", email: "student@stthomas.edu", name: "Test Student" };
  const logout = vi.fn();
  return { useAuth: () => ({ user, logout }) };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: mockMaybeSingle })) })),
      upsert: mockUpsert,
    })),
    auth: { updateUser: mockUpdateUser },
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn().mockResolvedValue({ data: null, error: null }),
        upload: vi.fn().mockResolvedValue({ error: null }),
        remove: vi.fn().mockResolvedValue({ error: null }),
      })),
    },
  },
}));

describe("Profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMaybeSingle.mockResolvedValue({
      data: {
        name: "Test Student",
        major: "Accounting",
        year: "Junior",
        linkedin_url: "",
        avatar_path: null,
      },
      error: null,
    });
    mockUpsert.mockReturnValue({ select: vi.fn(() => ({ single: mockSavedProfileSingle })) });
    mockSavedProfileSingle.mockResolvedValue({ data: { avatar_path: null }, error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
  });

  it("saves the signed-in student's own profile", async () => {
    render(<MemoryRouter><Profile /></MemoryRouter>);

    const major = await screen.findByLabelText("Major");
    await waitFor(() => expect(major).toHaveValue("Accounting"));
    fireEvent.change(major, { target: { value: "Finance" } });
    fireEvent.change(screen.getByLabelText(/LinkedIn URL/), {
      target: { value: "https://www.linkedin.com/in/test-student" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));

    await waitFor(() => expect(mockUpsert).toHaveBeenCalled());
    expect(mockUpsert).toHaveBeenCalledWith({
      id: "student-123",
      name: "Test Student",
      major: "Finance",
      year: "Junior",
      linkedin_url: "https://www.linkedin.com/in/test-student",
      avatar_path: null,
    });
  });

  it("does not submit a non-LinkedIn profile URL", async () => {
    render(<MemoryRouter><Profile /></MemoryRouter>);

    const linkedin = await screen.findByLabelText(/LinkedIn URL/);
    fireEvent.change(linkedin, { target: { value: "https://example.com/student" } });
    fireEvent.click(screen.getByRole("button", { name: "Save profile" }));

    expect(mockUpsert).not.toHaveBeenCalled();
  });
});
