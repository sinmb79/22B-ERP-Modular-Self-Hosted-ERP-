export interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  quantityOnHand: number;
  reorderPoint: number;
  unitCostKrw: number;
  location: string;
}

export interface InventorySummary {
  itemCount: number;
  totalUnits: number;
  lowStockCount: number;
  inventoryValueKrw: number;
}

export interface InventoryModuleDetails {
  summary: InventorySummary;
  items: InventoryItem[];
}

export function buildInventoryDetails(items: InventoryItem[]): InventoryModuleDetails {
  const summary = items.reduce<InventorySummary>(
    (accumulator, item) => ({
      itemCount: accumulator.itemCount + 1,
      totalUnits: accumulator.totalUnits + item.quantityOnHand,
      lowStockCount:
        item.quantityOnHand <= item.reorderPoint
          ? accumulator.lowStockCount + 1
          : accumulator.lowStockCount,
      inventoryValueKrw: accumulator.inventoryValueKrw + item.quantityOnHand * item.unitCostKrw
    }),
    {
      itemCount: 0,
      totalUnits: 0,
      lowStockCount: 0,
      inventoryValueKrw: 0
    }
  );

  return {
    summary,
    items: [...items].sort((left, right) => left.sku.localeCompare(right.sku))
  };
}

