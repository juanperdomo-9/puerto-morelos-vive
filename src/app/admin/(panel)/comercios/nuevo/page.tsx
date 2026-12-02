import { randomInt } from "node:crypto";
import { adminT } from "@/lib/admin/i18n";
import { listCategories, listCities } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { isStorageConfigured } from "@/lib/storage";
import { PageHeader } from "@/components/admin/ui";
import { BusinessForm } from "@/components/admin/BusinessForm";
import { saveBusiness } from "../actions";

export default async function NewBusinessPage() {
  await requireAdmin();
  const [cities, categories] = await Promise.all([listCities(), listCategories()]);

  return (
    <>
      <PageHeader title={adminT("businesses.new")} back={{ href: "/admin/comercios", label: adminT("businesses.title") }} />
      <BusinessForm
        action={saveBusiness.bind(null, null)}
        cities={cities.map((c) => ({ value: c.id, label: c.nameEs }))}
        categories={categories.map((c) => ({ value: c.id, label: c.nameEs }))}
        storageEnabled={isStorageConfigured()}
        initial={{
          name: "", slug: "", cityId: "", categoryId: "", taglineEs: "", taglineEn: "", guideEs: "", guideEn: "",
          address: "", mapsUrl: "", instagram: "", whatsapp: "", photos: [], active: true,
          pin: String(randomInt(0, 10000)).padStart(4, "0"),
        }}
      />
    </>
  );
}
