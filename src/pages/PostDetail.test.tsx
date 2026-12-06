import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PostDetail from "./PostDetail";

const mocks = vi.hoisted(() => ({
  user: { id: "asker-1", email: "asker@stthomas.edu", name: "Alex Student" },
  markBestAnswer: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: mocks.user, logout: vi.fn() }),
}));

vi.mock("@/hooks/usePosts", () => ({
  usePostDetail: () => ({
    post: {
      id: "post-1",
      course_id: "acct311",
      user_id: "asker-1",
      author_name: "Alex Student",
      is_anonymous: false,
      content: "Can someone explain this topic?",
      link: null,
      likes: 0,
      hearts: 0,
      best_answer_id: null,
      created_at: "2026-12-06T10:00:00Z",
    },
    replies: [{
      id: "reply-1",
      post_id: "post-1",
      user_id: "classmate-1",
      author_name: "Jamie L.",
      is_anonymous: false,
      content: "Here is the explanation.",
      created_at: "2026-12-06T10:30:00Z",
    }],
    isLoading: false,
    addReply: vi.fn(),
    editReply: vi.fn(),
    markBestAnswer: mocks.markBestAnswer,
  }),
}));

function renderPostDetail() {
  return render(
    <MemoryRouter initialEntries={["/course/acct311/post/post-1"]}>
      <Routes>
        <Route path="/course/:courseId/post/:postId" element={<PostDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("PostDetail best answers", () => {
  beforeEach(() => {
    mocks.user = { id: "asker-1", email: "asker@stthomas.edu", name: "Alex Student" };
    mocks.markBestAnswer.mockReset();
    mocks.markBestAnswer.mockResolvedValue({ error: null });
  });

  it("lets the original asker mark a reply as the best answer", async () => {
    renderPostDetail();
    fireEvent.click(screen.getByRole("button", { name: "Mark as best answer" }));
    await waitFor(() => expect(mocks.markBestAnswer).toHaveBeenCalledWith("reply-1"));
  });

  it("does not show the best-answer control to classmates", () => {
    mocks.user = { id: "classmate-1", email: "classmate@stthomas.edu", name: "Jamie L." };
    renderPostDetail();
    expect(screen.queryByRole("button", { name: "Mark as best answer" })).not.toBeInTheDocument();
  });
});
