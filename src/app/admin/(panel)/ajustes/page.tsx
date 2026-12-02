import { adminT, adminTKey } from "@/lib/admin/i18n";
import { getSettings, listAdmins, listCategories, listCities } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { emblems } from "@/components/graphics/icons";
import { PageHeader, Panel, StatusPill } from "@/components/admin/ui";
import { AddMemberForm, GeneralForm, NamedRowForm, PasswordForm } from "@/components/admin/SettingsForms";
import { addAdmin, changeMyPassword, saveCategory, saveCity, saveGeneral, toggleAdmin } from "./actions";

const ICONS = Object.keys(emblems);

export default async function SettingsPage() {
  const me = await requireAdmin();
  const [settings, cities, categories, team] = await Promise.all([getSettings(), listCities(), listCategories(), listAdmins()]);
  const t = (k: string) => adminTKey(`settings.${k}`);

  return (
    <>
      <PageHeader title={t("title")} />
      <div className="grid gap-6">
        <Panel title={`${t("price")} · ${t("contact")}`} description={t("contactHint")}>
          <GeneralForm action={saveGeneral} price={settings.cardPriceMxn} priceUsd={settings.cardPriceUsd} contact={settings.contact} />
        </Panel>

        <Panel title={t("cities")}>
          <div className="grid gap-5">
            {cities.map((c) => (
              <NamedRowForm key={c.id} action={saveCity.bind(null, c.id)} initial={c} />
            ))}
            <div className="border-t border-dashed border-ink/20 pt-5">
              <NamedRowForm action={saveCity.bind(null, null)} submitLabel={t("addCity")} />
            </div>
          </div>
        </Panel>

        <Panel title={t("categories")}>
          <div className="grid gap-5">
            {categories.map((c) => (
              <NamedRowForm key={c.id} action={saveCategory.bind(null, c.id)} initial={c} icons={ICONS} />
            ))}
            <div className="border-t border-dashed border-ink/20 pt-5">
              <NamedRowForm action={saveCategory.bind(null, null)} icons={ICONS} submitLabel={t("addCategory")} />
            </div>
          </div>
        </Panel>

        <Panel title={t("team")} description={t("teamHint")}>
          <ul className="mb-6 grid gap-2">
            {team.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-ink/12 px-4 py-3">
                <span className="font-semibold">
                  {a.name}
                  {a.id === me.id && <span className="ml-1.5 font-normal text-muted">({t("you")})</span>}
                </span>
                <span className="text-sm text-muted">{a.email}</span>
                <StatusPill active={a.active} labels={[adminT("common.active"), t("noAccess")]} />
                {a.id !== me.id && (
                  <form action={toggleAdmin.bind(null, a.id)} className="ml-auto">
                    <button className="text-sm font-semibold underline-offset-4 hover:underline">
                      {a.active ? t("deactivate") : t("reactivate")}
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          <AddMemberForm action={addAdmin} />
        </Panel>

        <Panel title={t("myPassword")}>
          <PasswordForm action={changeMyPassword} />
        </Panel>
      </div>
    </>
  );
}
