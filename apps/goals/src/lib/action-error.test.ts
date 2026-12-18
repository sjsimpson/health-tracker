import { describe, expect, it } from "vitest";

import { actionErrorMessage } from "./action-error";

const messages = { invalid: "check it", failed: "try again" };

describe("actionErrorMessage", () => {
  it("asks to check the input when the server rejected it", () => {
    expect(
      actionErrorMessage({ validationErrors: { weight: {} } }, messages)
    ).toBe("check it");
  });

  it("asks to try again for anything else", () => {
    expect(actionErrorMessage({}, messages)).toBe("try again");
  });
});
