import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { OfflineBanner } from "../OfflineBanner";

describe("OfflineBanner", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when online and toggles banner on offline/online events", () => {
    let onlineState = true;
    vi.spyOn(window.navigator, "onLine", "get").mockImplementation(() => onlineState);

    render(<OfflineBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => {
      onlineState = false;
      window.dispatchEvent(new Event("offline"));
    });

    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent(/Offline mode/i);
    expect(banner).toHaveTextContent(/saved SM-2 flashcards and past quizzes/i);

    act(() => {
      onlineState = true;
      window.dispatchEvent(new Event("online"));
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows the offline banner immediately when initially rendered offline", () => {
    vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);

    render(<OfflineBanner />);
    expect(screen.getByRole("status")).toHaveTextContent(/Offline mode/i);
  });
});
