import { PlaceList } from "@/components/admin/place-list";
import { SettingsEditor } from "@/components/admin/settings-editor";
import { requireAdminPage } from "@/lib/admin";
import { getAreas, getColleges, getSettings } from "@/lib/data";

export default async function SettingsPage() {
  await requireAdminPage();
  const [settings, colleges, areas] = await Promise.all([getSettings(), getColleges(), getAreas()]);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      <SettingsEditor settings={settings} />
      <PlaceList table="colleges" title="Colleges" rows={colleges} />
      <PlaceList table="areas" title="Areas" rows={areas} />
    </div>
  );
}
