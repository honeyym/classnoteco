/**
 * Access control test suite.
 * Verifies client-side auth gates (ProtectedRoute). RLS is enforced server-side.
 *
 * For full RLS integration tests with local Supabase:
 *   supabase start
 *   npm run test -- src/__tests__/access-control.test.tsx
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "@/App";

const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();

// Initial route for each test (set in beforeEach)
let initialEntries = ["/"];

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = (await importOriginal()) as object;
  return {
    ...actual,
    BrowserRouter: ({ children }: { children: React.ReactNode }) => (
      <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
    ),
  };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: () =>
        mockOnAuthStateChange() ?? {
          data: { subscription: { unsubscribe: vi.fn() } },
        },
      mfa: {
        getAuthenticatorAssuranceLevel: () =>
          Promise.resolve({
            data: { currentLevel: "aal2", nextLevel: "aal2" },
            error: null,
          }),
      },
    },
    from: vi.fn(() => {
      const promise = Promise.resolve({ data: [], error: null });
      const chain: Record<string, unknown> = {
        select: vi.fn().mockImplementation(() => chain),
        eq: vi.fn().mockImplementation(() => chain),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
        order: vi.fn().mockImplementation(() => chain),
        limit: vi.fn().mockImplementation(() => promise),
        insert: vi.fn().mockResolvedValue({ error: null }),
        update: vi.fn().mockImplementation(() => chain),
        in: vi.fn().mockImplementation(() => promise),
        then: (onFulfilled: (v: { data: unknown[]; error: null }) => void) =>
          promise.then(onFulfilled),
        catch: promise.catch.bind(promise),
      };
      return chain;
    }),
  },
}));

describe("Access control", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    initialEntries = ["/"];
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  describe("ProtectedRoute (auth gate)", () => {
    it("redirects unauthenticated users from /dashboard to /login", async () => {
      initialEntries = ["/dashboard"];
      render(<App />);

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: /Welcome back/i })).toBeInTheDocument();
      });
      expect(screen.getByRole("button", { name: /Sign in/i })).toBeInTheDocument();
    });

    it("redirects unauthenticated users from /course/:id to /login", async () => {
      initialEntries = ["/course/acct311"];
      render(<App />);

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: /Welcome back/i })).toBeInTheDocument();
      });
    });

    it("redirects unauthenticated users from /profile to /login", async () => {
      initialEntries = ["/profile"];
      render(<App />);

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: /Welcome back/i })).toBeInTheDocument();
      });
    });

    it("allows authenticated users to access /dashboard", async () => {
      mockGetSession.mockResolvedValue({
        data: {
          session: {
            user: {
              id: "user-1",
              email: "test@university.edu",
              user_metadata: { name: "Test User" },
            },
            access_token: "token",
            refresh_token: "refresh",
          },
        },
      });

      initialEntries = ["/dashboard"];
      render(<App />);

      await waitFor(
        () => {
          expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
        },
        { timeout: 3000 }
      );
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("link", { name: "Feed" })).toHaveAttribute("href", "/feed");
      expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
    });
  });

  describe("PublicRoute (logged-in redirect)", () => {
    it("redirects authenticated users from /login to /dashboard", async () => {
      initialEntries = ["/login"];
      mockGetSession.mockResolvedValue({
        data: {
          session: {
            user: {
              id: "user-1",
              email: "test@edu",
              user_metadata: { name: "Test" },
            },
            access_token: "t",
            refresh_token: "r",
          },
        },
      });

      render(<App />);

      await waitFor(
        () => {
          expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
        },
        { timeout: 3000 }
      );
    });
  });
});
