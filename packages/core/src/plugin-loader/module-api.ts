export interface ERPModuleManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  author: string;
  dependencies: string[];
  koreanFeatures: Record<string, boolean>;
  requiredPermissions: string[];
  dbPrefix: string;
}

export interface NavigationItem {
  id: string;
  href: string;
  label: string;
}

export interface DashboardWidget {
  id: string;
  title: string;
  value: string;
  description: string;
}

export interface ERPModuleCatalogItem extends ERPModuleManifest {
  enabled: boolean;
  navigation: NavigationItem[];
  widgets: DashboardWidget[];
}

