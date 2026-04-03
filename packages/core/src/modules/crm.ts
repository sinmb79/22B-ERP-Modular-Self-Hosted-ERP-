export type OpportunityStage = "lead" | "proposal" | "negotiation" | "won" | "lost";

export interface OpportunityRecord {
  id: number;
  title: string;
  companyName: string;
  stage: OpportunityStage;
  amountKrw: number;
  owner: string;
  expectedCloseDate: string;
}

export interface CrmSummary {
  opportunityCount: number;
  openOpportunityCount: number;
  pipelineAmountKrw: number;
  wonAmountKrw: number;
}

export interface CrmModuleDetails {
  summary: CrmSummary;
  opportunities: OpportunityRecord[];
}

export function buildCrmDetails(opportunities: OpportunityRecord[]): CrmModuleDetails {
  const summary = opportunities.reduce<CrmSummary>(
    (accumulator, opportunity) => ({
      opportunityCount: accumulator.opportunityCount + 1,
      openOpportunityCount:
        opportunity.stage === "won" || opportunity.stage === "lost"
          ? accumulator.openOpportunityCount
          : accumulator.openOpportunityCount + 1,
      pipelineAmountKrw:
        opportunity.stage === "won" || opportunity.stage === "lost"
          ? accumulator.pipelineAmountKrw
          : accumulator.pipelineAmountKrw + opportunity.amountKrw,
      wonAmountKrw:
        opportunity.stage === "won"
          ? accumulator.wonAmountKrw + opportunity.amountKrw
          : accumulator.wonAmountKrw
    }),
    {
      opportunityCount: 0,
      openOpportunityCount: 0,
      pipelineAmountKrw: 0,
      wonAmountKrw: 0
    }
  );

  return {
    summary,
    opportunities: [...opportunities].sort((left, right) =>
      left.expectedCloseDate.localeCompare(right.expectedCloseDate)
    )
  };
}
