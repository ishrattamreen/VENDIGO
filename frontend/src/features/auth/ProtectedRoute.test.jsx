import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "./useAuth";

vi.mock("./useAuth");

function renderAt(status) {
  useAuth.mockReturnValue({ status, retry: vi.fn() });
  render(
    <MemoryRouter initialEntries={["/secret"]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/secret" element={<p>secret page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  it("shows content when authenticated", () => {
    renderAt("authenticated");
    expect(screen.getByText("secret page")).toBeInTheDocument();
  });
  it.each(["unauthenticated", "needs_profile"])("redirects to login when %s", (status) => {
    renderAt(status);
    expect(screen.getByText("login page")).toBeInTheDocument();
  });
  it("shows a splash while loading", () => {
    renderAt("loading");
    expect(screen.getByRole("status")).toHaveTextContent("Preparing your VENDIGO workspace...");
  });
  it("offers a retry when the account can't load", () => {
    renderAt("error");
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });
});
