import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/data";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  const { site_name } = await getSettings();
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-sm content-center px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{site_name} admin</h1>
      <LoginForm />
    </main>
  );
}
