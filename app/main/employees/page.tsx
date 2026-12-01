import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PencilIcon } from "lucide-react";
import { OFFICE_LABELS } from "@/lib/holidays";
import { CATEGORY_LABELS, formatCategoryWithGrade, supportsGrade, type Category } from "@/lib/categories";
import { BackNav } from "@/components/back-nav";
import { EmployeesCsvExport, type EmployeeCsvRow } from "@/components/employees/employees-csv-export";
import { strings } from "@/lib/strings";

export default async function EmployeesPage() {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getClaims();
  if (authError || !authData?.claims) {
    redirect("/auth/login");
  }

  const { data: currentEmployee } = await supabase
    .from("employees")
    .select("role")
    .eq("user_id", authData.claims.sub)
    .single();

  if (currentEmployee?.role !== "admin" && currentEmployee?.role !== "super-admin") {
    redirect("/main");
  }

  const { data: employees } = await supabase
    .from("employees")
    .select(`
      id, name, email, office, category, grade, company, cost_per_hour, role, created_at, exit_date,
      employee_skills ( level, skills ( name ) )
    `)
    .order("name");

  const csvRows: EmployeeCsvRow[] = (employees ?? []).map((emp) => {
    const rawSkills = (emp.employee_skills ?? []) as unknown as Array<{
      level: number | null;
      skills: { name: string } | Array<{ name: string }> | null;
    }>;

    const skillsText = rawSkills
      .map((es) => {
        const skillObj = Array.isArray(es.skills) ? es.skills[0] : es.skills;
        if (!skillObj?.name) return null;
        return `${skillObj.name} (${es.level ?? 1})`;
      })
      .filter((s): s is string => Boolean(s))
      .sort((a, b) => a.localeCompare(b, "es"))
      .join(", ");

    const isExterno = emp.category === "Externo";

    return {
      name: emp.name,
      email: emp.email,
      skills: skillsText,
      category: emp.category
        ? (CATEGORY_LABELS[emp.category as Category] ?? emp.category)
        : "",
      level: supportsGrade(emp.category) && emp.grade != null ? String(emp.grade) : "",
      externalCompany: isExterno ? (emp.company ?? "") : "",
      hourlyRate: isExterno && emp.cost_per_hour != null ? String(emp.cost_per_hour) : "",
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <BackNav />
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">{strings.employees.listTitle}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {strings.employees.listCount(employees?.length ?? 0)}
          </p>
        </div>
        <EmployeesCsvExport rows={csvRows} />
      </div>

      {employees && employees.length > 0 ? (
        <div className="rounded-md border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b">
                <th className="text-left font-medium px-4 py-3">{strings.employees.colName}</th>
                <th className="text-left font-medium px-4 py-3">{strings.employees.colEmail}</th>
                <th className="text-left font-medium px-4 py-3">{strings.employees.colOffice}</th>
                <th className="text-left font-medium px-4 py-3">{strings.employees.colCategory}</th>
                <th className="text-left font-medium px-4 py-3">{strings.employees.colRole}</th>
                <th className="text-left font-medium px-4 py-3">{strings.employees.colJoined}</th>
                <th className="text-left font-medium px-4 py-3">{strings.employees.colExitDate}</th>
                <th className="text-left font-medium px-4 py-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {employees.map((emp) => {
                const today = new Date().toISOString().split("T")[0];
                const isInactive = !!emp.exit_date && emp.exit_date <= today;
                return (
                <tr key={emp.id} className={isInactive ? "opacity-60 bg-muted/20 hover:bg-muted/30 transition-colors" : "hover:bg-muted/30 transition-colors"}>
                  <td className="px-4 py-3 font-medium">
                    {emp.name}
                    {isInactive && (
                      <Badge variant="secondary" className="ml-2 text-xs">{strings.employees.badgeBaja}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{emp.email}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {OFFICE_LABELS[emp.office as keyof typeof OFFICE_LABELS] ?? emp.office}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatCategoryWithGrade(emp.category, emp.grade)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={emp.role === "admin" ? "default" : "secondary"}>
                      {emp.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(emp.created_at).toLocaleDateString("es-ES", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {emp.exit_date
                      ? new Date(emp.exit_date).toLocaleDateString("es-ES", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {/* Regular admins cannot edit super-admin employees */}
                    {(emp.role !== "super-admin" || currentEmployee?.role === "super-admin") && (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/main/employees/${emp.id}/edit`}>
                          <PencilIcon className="size-4" />
                        </Link>
                      </Button>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground py-8 text-center">{strings.employees.empty}</p>
      )}
    </div>
  );
}
