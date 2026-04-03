import { ModuleFrame } from "../../../components/module-frame/module-frame";

export default async function ModulePage({
  params
}: {
  params: Promise<{ module: string }>;
}) {
  const resolved = await params;

  return <ModuleFrame moduleId={resolved.module} />;
}
