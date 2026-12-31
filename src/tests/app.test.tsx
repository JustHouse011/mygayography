import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, it, expect, vi } from "vitest";
import App from "../app/App";
vi.mock("../features/editorial/Editorial", () => ({
  default: () => (
    <main id="main">
      <h1>My Gayography</h1>
    </main>
  ),
}));
afterEach(cleanup);
it("promotes the editorial route and preserves accessible navigation", async () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "My Gayography" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
    "href",
    "#main",
  );
});
it("offers a way home from unknown routes", () => {
  render(
    <MemoryRouter initialEntries={["/unknown"]}>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Return home" })).toHaveAttribute(
    "href",
    "/",
  );
});
