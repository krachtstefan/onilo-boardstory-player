import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "vite-plus/test";
import { useRecording } from "../use-recording";

afterEach(cleanup);

test("starting without a video reports a failed take", () => {
  const { result } = renderHook(() => useRecording(null));
  act(() => result.current.start(1));
  expect(result.current.attempt).toMatchObject({ phase: "idle", notices: ["failed"] });
});

test("losing the video while asking for permission ends the wait", () => {
  const { result } = renderHook(() => useRecording(null));
  act(() => {
    result.current.send({ type: "start", id: "a", from: 60, start: 60, speed: 1 });
    result.current.send({ type: "allowed" });
  });
  expect(result.current.attempt).toEqual({ phase: "idle", returnTo: 60, notices: ["failed"] });
});
