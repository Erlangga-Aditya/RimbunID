import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "./ThemeToggle";

function mockMediaScheme(dark: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-color-scheme: dark") ? dark : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("mengunci mode terang bila sistem sedang gelap dan menyimpan pilihan", async () => {
    mockMediaScheme(true);
    render(<ThemeToggle />);

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("dark"));

    await userEvent.click(screen.getByRole("button", { name: /mode terang/i }));

    expect(localStorage.getItem("rimbunid-theme")).toBe("light");
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("light"));
  });

  it("mengunci mode gelap bila sistem sedang terang", async () => {
    mockMediaScheme(false);
    render(<ThemeToggle />);

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("light"));

    await userEvent.click(screen.getByRole("button", { name: /mode gelap/i }));

    expect(localStorage.getItem("rimbunid-theme")).toBe("dark");
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("dark"));
  });
});