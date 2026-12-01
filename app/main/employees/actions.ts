"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getCategoryDays, CATEGORIES, GRADES, supportsGrade } from "@/lib/categories";

export async function updateEmployee(
  employeeId: string,
  formData: FormData
) {
  const supabase = await createClient();

  const { data: authData } = await supabase.auth.getClaims();
  if (!authData?.claims) redirect("/auth/login");

  // Verify caller is admin
  const { data: caller } = await supabase
    .from("employees")
    .select("role")
    .eq("user_id", authData.claims.sub)
    .single();

  if (caller?.role !== "admin" && caller?.role !== "super-admin") {
    return { error: "Not authorized" };
  }

  // Fetch the target employee to check if they're a super-admin
  const { data: targetEmployee } = await supabase
    .from("employees")
    .select("role")
    .eq("id", employeeId)
    .single();

  if (targetEmployee?.role === "super-admin" && caller?.role !== "super-admin") {
    return { error: "Super-admin employees can only be modified by other super-admins" };
  }

  const name             = (formData.get("name")              as string)?.trim();
  const office           = (formData.get("office")            as string)?.trim();
  const role             = (formData.get("role")              as string)?.trim();
  const category         = (formData.get("category")          as string)?.trim();
  const gradeRaw         = (formData.get("grade")             as string | null)?.trim();
  const parsedGrade      = gradeRaw ? parseInt(gradeRaw, 10) : null;
  const company          = (formData.get("company")           as string | null)?.trim() || null;
  const costRaw          = (formData.get("cost_per_hour")     as string)?.trim();
  const costPerHour      = costRaw !== "" && costRaw != null ? parseFloat(costRaw) : null;
  const weeklyHoursRaw   = (formData.get("weekly_hours")      as string)?.trim();
  const weeklyHours      = weeklyHoursRaw !== "" && weeklyHoursRaw != null ? parseInt(weeklyHoursRaw, 10) : 42;
  const exitDateRaw      = (formData.get("exit_date")         as string)?.trim();
  const exitDate         = exitDateRaw !== "" && exitDateRaw != null ? exitDateRaw : null;
  const customVacRaw     = (formData.get("custom_vacation_days") as string)?.trim();
  const customVacationDays = customVacRaw !== "" && customVacRaw != null
    ? parseInt(customVacRaw, 10)
    : null;

  if (!name || !office || !role || !category) {
    return { error: "All fields are required" };
  }

  if (!(CATEGORIES as readonly string[]).includes(category)) {
    return { error: "Invalid category" };
  }

  if (category === "Externo" && !company) {
    return { error: "Company is required for external employees" };
  }

  let grade: number | null = null;
  if (supportsGrade(category) && parsedGrade != null) {
    if (!(GRADES as readonly number[]).includes(parsedGrade)) {
      return { error: "Invalid grade" };
    }
    grade = parsedGrade;
  }

  const { error } = await supabase
    .from("employees")
    .update({
      name,
      office,
      role,
      category,
      grade,
      company: category === "Externo" ? company : null,
      cost_per_hour: costPerHour,
      weekly_hours: weeklyHours,
      exit_date: exitDate,
      custom_vacation_days: customVacationDays,
    })
    .eq("id", employeeId);

  if (error) return { error: error.message };

  // Update vacation balance total_days for current + next year based on new category
  const maxDays = await getCategoryDays(supabase, category, customVacationDays);
  const currentYear = new Date().getFullYear();
  const yearsToPropagate = [currentYear, currentYear + 1];
  for (const yr of yearsToPropagate) {
    await supabase
      .from("vacation_balances")
      .upsert(
        { employee_id: employeeId, year: yr, total_days: maxDays },
        { onConflict: "employee_id,year", ignoreDuplicates: false }
      );
  }

  redirect("/main/employees");
}
