"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  GRADES,
  PROFILE_CATEGORIES,
  getCategoryDays,
  supportsGrade,
} from "@/lib/categories";
import { OFFICE_LABELS, type Office } from "@/lib/holidays";
import { strings } from "@/lib/strings";

const VALID_OFFICES = Object.keys(OFFICE_LABELS) as Office[];

export type UpdateProfileInput = {
  name: string;
  office: string;
  category: string;
  grade: number | null;
};

export async function updateMyProfile(
  input: UpdateProfileInput
): Promise<{ error?: string }> {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getClaims();
  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const { data: employee, error: empError } = await supabase
    .from("employees")
    .select("id, category, custom_vacation_days")
    .eq("user_id", authData.claims.sub)
    .single();

  if (empError || !employee) {
    return { error: strings.vacations.noProfile };
  }

  // External employees cannot edit their data, category, or grade
  if (employee.category === "Externo") {
    return { error: strings.profile.externalReadOnlyError };
  }

  const name = input.name.trim();
  const office = input.office.trim();
  const category = input.category.trim();

  if (!name) {
    return { error: strings.profile.errorNameRequired };
  }

  if (!VALID_OFFICES.includes(office as Office)) {
    return { error: strings.profile.errorInvalidOffice };
  }

  const isProfileCategory = (PROFILE_CATEGORIES as readonly string[]).includes(category);
  const keepNonStandardCategory =
    !isProfileCategory &&
    (employee.category === "Socio" || employee.category === "Intern") &&
    category === employee.category;

  if (!isProfileCategory && !keepNonStandardCategory) {
    return { error: strings.profile.errorInvalidCategory };
  }

  let nextGrade: number | null = null;
  if (supportsGrade(category)) {
    if (
      input.grade == null ||
      !(GRADES as readonly number[]).includes(input.grade)
    ) {
      return { error: strings.profile.errorInvalidGrade };
    }
    nextGrade = input.grade;
  }

  const { error: updateError } = await supabase
    .from("employees")
    .update({
      name,
      office,
      category,
      grade: nextGrade,
    })
    .eq("id", employee.id);

  if (updateError) {
    return { error: updateError.message };
  }

  // Propagate vacation balance if category changed
  if (category !== employee.category) {
    const maxDays = await getCategoryDays(
      supabase,
      category,
      employee.custom_vacation_days
    );
    const currentYear = new Date().getFullYear();
    for (const yr of [currentYear, currentYear + 1]) {
      await supabase
        .from("vacation_balances")
        .upsert(
          { employee_id: employee.id, year: yr, total_days: maxDays },
          { onConflict: "employee_id,year", ignoreDuplicates: false }
        );
    }
  }

  revalidatePath("/main/profile");
  revalidatePath("/main");
  revalidatePath("/main/vacations");
  revalidatePath("/main/employees");

  return {};
}
