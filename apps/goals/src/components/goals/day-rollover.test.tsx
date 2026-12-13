// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DayRollover } from "./day-rollover";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("DayRollover", () => {
  it("refreshes once when the day changes in the user's zone", () => {
    vi.setSystemTime(new Date("2026-12-02T06:59:58Z"));
    render(<DayRollover timeZone="America/Denver" />);

    act(() => vi.advanceTimersByTime(1_000));
    expect(refresh).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(2_000));
    expect(refresh).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(60_000));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("doesn't refresh while the day stays the same, whatever events fire", () => {
    vi.setSystemTime(new Date("2026-12-05T18:00:00Z"));
    render(<DayRollover timeZone="America/Denver" />);

    act(() => vi.advanceTimersByTime(5 * 60_000));
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes on focus after the day changed while the tab was asleep", () => {
    vi.setSystemTime(new Date("2026-12-02T12:00:00Z"));
    render(<DayRollover timeZone="UTC" />);

    vi.setSystemTime(new Date("2026-12-03T08:00:00Z"));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(refresh).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(10_000));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("refreshes on pageshow after the day changed", () => {
    vi.setSystemTime(new Date("2026-12-02T12:00:00Z"));
    render(<DayRollover timeZone="UTC" />);

    vi.setSystemTime(new Date("2026-12-03T08:00:00Z"));
    act(() => {
      window.dispatchEvent(new Event("pageshow"));
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("refreshes on visibilitychange after the day changed", () => {
    vi.setSystemTime(new Date("2026-12-02T12:00:00Z"));
    render(<DayRollover timeZone="UTC" />);

    vi.setSystemTime(new Date("2026-12-03T08:00:00Z"));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("stops checking and listening after unmount", () => {
    vi.setSystemTime(new Date("2026-12-02T23:59:59Z"));
    const { unmount } = render(<DayRollover timeZone="UTC" />);
    unmount();

    act(() => vi.advanceTimersByTime(5_000));
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new Event("pageshow"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(refresh).not.toHaveBeenCalled();
  });
});
