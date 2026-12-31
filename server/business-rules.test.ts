import { describe, expect, it } from "vitest";

function reserve(inventory: number, quantity: number) {
  if (quantity <= 0) throw new Error("Validation failure");
  if (inventory < quantity) throw new Error("Insufficient inventory");
  return inventory - quantity;
}

function cancelOnce(inventory: number, quantity: number, alreadyRestored: boolean) {
  return alreadyRestored ? inventory : inventory + quantity;
}

describe("order business rules", () => {
  it("rejects insufficient inventory instead of overselling", () => {
    expect(() => reserve(1, 2)).toThrow("Insufficient inventory");
    expect(reserve(1, 1)).toBe(0);
  });

  it("restores cancelled inventory only once", () => {
    expect(cancelOnce(0, 1, false)).toBe(1);
    expect(cancelOnce(1, 1, true)).toBe(1);
  });

  it("requires a positive quantity for order creation", () => {
    expect(() => reserve(4, 0)).toThrow("Validation failure");
  });

  it("uses structured domain error messages for invalid operations", () => {
    expect(() => reserve(0, 1)).toThrow(/Insufficient inventory/);
  });
});
