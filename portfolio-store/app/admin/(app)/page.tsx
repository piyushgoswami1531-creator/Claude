import AdminHome from "@/components/admin/AdminHome";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import { isAiEnabled, requireAdmin } from "@/lib/admin";
import { getAdminCategories, getAdminProducts } from "@/lib/adminData";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // AI suggestions can take a few seconds

export default async function AdminPage() {
  const { supabase } = await requireAdmin();
  const [products, categories] = await Promise.all([getAdminProducts(supabase), getAdminCategories(supabase)]);

  return (
    <AdminHome products={products} categories={categories} aiEnabled={isAiEnabled()}>
      <InstallPrompt dismissKey="shop-manager-install-dismissed" title="Put this app on your home screen" text="Open it with one tap, like any other app." className="mt-6" />
    </AdminHome>
  );
}
