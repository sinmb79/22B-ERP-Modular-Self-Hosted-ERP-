import { describe, expect, test } from "vitest";

import { buildInventoryDetails, type InventoryItem } from "../src/modules/inventory";

describe("buildInventoryDetails", () => {
  test("computes stock, low-stock, and valuation totals", () => {
    const items: InventoryItem[] = [
      {
        id: 1,
        sku: "INV-001",
        name: "Canvas Tote",
        quantityOnHand: 32,
        reorderPoint: 10,
        unitCostKrw: 12000,
        location: "Seoul"
      },
      {
        id: 2,
        sku: "INV-002",
        name: "Sticker Pack",
        quantityOnHand: 5,
        reorderPoint: 8,
        unitCostKrw: 2000,
        location: "Seoul"
      }
    ];

    expect(buildInventoryDetails(items).summary).toEqual({
      itemCount: 2,
      totalUnits: 37,
      lowStockCount: 1,
      inventoryValueKrw: 394000
    });
  });
});

