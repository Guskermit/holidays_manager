import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackNav } from "@/components/back-nav";
import { ProfileForm } from "@/components/profile/profile-form";
import { getEffectiveEmployee } from "@/lib/impersonation";
import { strings } from "@/lib/strings";

export default async function ProfilePage() {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getClaims();
  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const { data: realEmployee } = await supabase
    .from("employees")
    .select("id, name, email, office, role, category, grade, company")
    .eq("user_id", authData.claims.sub)
    .single();

  const { effectiveId, isImpersonating } = await getEffectiveEmployee(supabase, {
    id: realEmployee?.id ?? "",
    role: realEmployee?.role ?? "employee",
  });

  const { data: employee } = isImpersonating
    ? await supabase
        .from("employees")
        .select("id, name, email, office, role, category, grade, company")
        .eq("id", effectiveId)
        .single()
    : { data: realEmployee };

  if (!employee) {
    return (
      <div className="flex flex-col gap-6">
        <BackNav />
        <h1 className="text-2xl font-bold">{strings.profile.pageTitle}</h1>
        <p className="text-sm text-muted-foreground">{strings.vacations.noProfile}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <BackNav />
      <div>
        <h1 className="text-2xl font-bold">{strings.profile.pageTitle}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {strings.profile.pageSubtitle}
        </p>
      </div>

      <ProfileForm
        employee={employee}
        isImpersonating={isImpersonating}
      />
    </div>
  );
}
