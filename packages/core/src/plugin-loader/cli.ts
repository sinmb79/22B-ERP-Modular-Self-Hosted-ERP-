export type ModuleCliAction = "list" | "add" | "remove";

export interface ModuleCliArgs {
  action: ModuleCliAction;
  moduleId: string | null;
}

const usage = "Usage: module-cli.ts <list|add|remove> [module-id]";

export function parseModuleCliArgs(args: string[]): ModuleCliArgs {
  const [actionCandidate, moduleIdCandidate] = args;

  if (actionCandidate === "list") {
    return {
      action: "list",
      moduleId: null
    };
  }

  if ((actionCandidate === "add" || actionCandidate === "remove") && moduleIdCandidate) {
    return {
      action: actionCandidate,
      moduleId: moduleIdCandidate
    };
  }

  throw new Error(usage);
}

export function getModuleEnabledState(action: ModuleCliAction): boolean | null {
  if (action === "add") {
    return true;
  }

  if (action === "remove") {
    return false;
  }

  return null;
}

