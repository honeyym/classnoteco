import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import Dashboard from "./Dashboard";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "student-123", name: "Test Student" } }),
}));

vi.mock("@/hooks/useEnrollments", () => {
  const enrollment = { enrolledCourseIds: ["acct311", "busn100"], isLoading: false, enroll: vi.fn() };
  return { useEnrollments: () => enrollment };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        in: vi.fn(() => ({
          order: vi.fn(() => ({ limit: vi.fn().mockResolvedValue({ data: [], error: null }) })),
        })),
      })),
    })),
    channel: vi.fn(() => {
      const channel = { on: vi.fn(() => channel), subscribe: vi.fn(() => channel) };
      return channel;
    }),
    removeChannel: vi.fn(),
  },
}));

function CourseDestination() {
  const { courseId } = useParams();
  return <h1>Course page: {courseId}</h1>;
}

describe("Home course access", () => {
  it.each([
    ["ACCT 311", "acct311"],
    ["BUSN 100", "busn100"],
  ])("opens the original course page when %s is tapped", async (code, id) => {
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/course/:courseId" element={<CourseDestination />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link", { name: `Open ${code}` }));
    expect(await screen.findByRole("heading", { name: `Course page: ${id}` })).toBeInTheDocument();
  });
});