import { describe, expect, test } from "vitest";

import { buildCrmDetails, type OpportunityRecord } from "../src/modules/crm";

describe("buildCrmDetails", () => {
  test("computes open pipeline and won totals", () => {
    const opportunities: OpportunityRecord[] = [
      {
        id: 1,
        title: "Spring launch",
        companyName: "Studio A",
        stage: "proposal",
        amountKrw: 3200000,
        owner: "Kim",
        expectedCloseDate: "2026-04-22"
      },
      {
        id: 2,
        title: "Retail content pack",
        companyName: "Retail B",
        stage: "won",
        amountKrw: 1500000,
        owner: "Lee",
        expectedCloseDate: "2026-04-10"
      }
    ];

    expect(buildCrmDetails(opportunities).summary).toEqual({
      opportunityCount: 2,
      openOpportunityCount: 1,
      pipelineAmountKrw: 3200000,
      wonAmountKrw: 1500000
    });
  });
});
