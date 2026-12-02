import { adminT } from "@/lib/admin/i18n";
import { ActionForm, Field, SubmitButton } from "@/components/admin/form";
import { Stamp } from "@/components/graphics/Stamp";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <main className="grid min-h-svh place-items-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mx-auto mb-8 w-24 -rotate-12 text-coral">
          <Stamp id="login" text="PUERTO MORELOS VIVE! · EQUIPO · " emblem="faro" shape="double" />
        </div>
        <h1 className="text-center font-display text-4xl">{adminT("login.title")}</h1>
        <p className="mt-2 mb-8 text-center text-muted">{adminT("login.subtitle")}</p>
        <ActionForm action={login} className="grid gap-5 rounded-xl border border-ink/15 bg-card p-6 shadow-[0_20px_40px_-24px_rgb(20_33_61/0.4)]">
          <Field name="email" type="email" label={adminT("login.email")} autoComplete="username" required />
          <Field name="password" type="password" label={adminT("login.password")} autoComplete="current-password" required />
          <SubmitButton>{adminT("login.submit")}</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
