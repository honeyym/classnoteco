import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResetPassword from "./ResetPassword";

const { mockExchangeCode, mockUpdateUser } = vi.hoisted(() => ({
  mockExchangeCode: vi.fn(),
  mockUpdateUser: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      exchangeCodeForSession: mockExchangeCode,
      updateUser: mockUpdateUser,
    },
  },
}));

describe("password recovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/reset-password?code=recovery-code");
    mockExchangeCode.mockResolvedValue({ error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
  });

  it("processes the emailed recovery code before showing the form", async () => {
    render(<MemoryRouter><ResetPassword /></MemoryRouter>);

    await screen.findByRole("heading", { name: "Set new password" });
    expect(mockExchangeCode).toHaveBeenCalledWith("recovery-code");
  });

  it("updates the password without asking for the current password", async () => {
    render(<MemoryRouter><ResetPassword /></MemoryRouter>);

    await screen.findByRole("heading", { name: "Set new password" });
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "new-secure-password" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "new-secure-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({ password: "new-secure-password" });
    });
  });

  it("rejects a new password shorter than 8 characters", async () => {
    render(<MemoryRouter><ResetPassword /></MemoryRouter>);

    await screen.findByRole("heading", { name: "Set new password" });
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "short" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "short" } });
    fireEvent.submit(screen.getByRole("button", { name: "Update password" }).closest("form")!);

    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});
