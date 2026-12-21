import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BootScreen } from "./boot-screen";

describe("BootScreen", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("menyembunyikan dan menghapus loader setelah aplikasi terrender", async () => {
    document.body.innerHTML = '<div id="app-loader" class="app-loader"></div>';
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });

    render(<BootScreen />);

    await waitFor(() => expect(document.getElementById("app-loader")).toBeNull());
  });

  it("tidak melempar bila loader tidak ada", () => {
    document.body.innerHTML = '<div id="root"></div>';
    render(<BootScreen />);
    expect(document.getElementById("root")).not.toBeNull();
  });
});