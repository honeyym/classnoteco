import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminFeed from "./AdminFeed";
const mocks = vi.hoisted(() => ({ admin: false, insert: vi.fn(), eq: vi.fn() }));
vi.mock("@/hooks/useMajorFeed", () => ({ useAdminRole: () => ({ data: mocks.admin, isPending: false, isError: false }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "test-admin" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: mocks.eq }), insert: mocks.insert }) } }));
const renderPage = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><AdminFeed /></MemoryRouter></QueryClientProvider>);
describe("admin feed access and publishing", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.admin = false; mocks.eq.mockResolvedValue({ data: [], error: null }); mocks.insert.mockResolvedValue({ error: null }); });
  it("does not give students access to the form or submit anything", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Admin access required" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add feed item" })).not.toBeInTheDocument();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("adds a validated item with the signed-in admin as poster", async () => {
    mocks.admin = true;
    renderPage();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Accounting internship" } });
    fireEvent.change(screen.getByLabelText("Link"), { target: { value: "https://example.com/internship" } });
    fireEvent.change(screen.getByLabelText("Major"), { target: { value: "Accounting" } });
    fireEvent.click(screen.getByRole("button", { name: "Add feed item" }));
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith({ title: "Accounting internship", link: "https://example.com/internship", major: "Accounting", type: "job", description: "", deadline_or_date: null, posted_by: "test-admin" }));
    await screen.findByText("Feed item added.");
  });
});
