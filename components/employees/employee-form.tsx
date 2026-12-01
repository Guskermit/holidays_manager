"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OFFICE_LABELS, type Office } from "@/lib/holidays";
import { CATEGORIES, CATEGORY_LABELS, COMPANIES, GRADES, supportsGrade, type Category } from "@/lib/categories";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { updateEmployee } from "@/app/main/employees/actions";

type Props = {
  employee: {
    id: string;
    name: string;
    email: string;
    office: string;
    role: string;
    category: string;
    grade: number | null;
    company: string | null;
    cost_per_hour: number | null;
    weekly_hours: number | null;
    exit_date: string | null;
    custom_vacation_days: number | null;
  };
};

const OFFICES = Object.entries(OFFICE_LABELS) as [Office, string][];
const ROLES = ["employee", "admin"] as const;

export function EmployeeForm({ employee }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null); // eslint-disable-line @typescript-eslint/no-unused-vars
  const [isLoading, setIsLoading] = useState(false);
  const [selectedOffice, setSelectedOffice] = useState(employee.office);
  const [selectedRole, setSelectedRole] = useState(employee.role);
  const [selectedCategory, setSelectedCategory] = useState<Category>(
    (CATEGORIES as readonly string[]).includes(employee.category)
      ? (employee.category as Category)
      : "Staff"
  );
  const [selectedGrade, setSelectedGrade] = useState<number | null>(
    supportsGrade(employee.category) ? employee.grade : null
  );
  const [selectedCompany, setSelectedCompany] = useState(employee.company ?? "");
  const [exitDate, setExitDate] = useState(employee.exit_date ?? "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await updateEmployee(employee.id, formData);

    if (result?.error) {
      setError(result.error);
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-lg">
      {/* Name */}
      <div className="grid gap-2">
        <Label htmlFor="name">{strings.employees.formNameLabel}</Label>
        <Input
          id="name"
          name="name"
          required
          defaultValue={employee.name}
        />
      </div>

      {/* Email — read-only, managed by auth */}
      <div className="grid gap-2">
        <Label htmlFor="email">{strings.employees.formEmailLabel}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          value={employee.email}
          readOnly
          className="bg-muted cursor-not-allowed"
        />
        <p className="text-xs text-muted-foreground">
          {strings.employees.formEmailReadOnly}
        </p>
      </div>

      {/* Office */}
      <div className="grid gap-3">
        <Label>{strings.employees.formOfficeLabel}</Label>
        <div className="flex flex-wrap gap-2">
          {OFFICES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSelectedOffice(value)}
              className={cn(
                "px-4 py-2 rounded-full text-sm border transition-colors",
                selectedOffice === value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-input hover:bg-accent"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="office" value={selectedOffice} />
      </div>

      {/* Role */}
      <div className="grid gap-3">
        <Label>{strings.employees.formRoleLabel}</Label>
        <div className="flex gap-2">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedRole(r)}
              className={cn(
                "px-4 py-2 rounded-full text-sm border transition-colors capitalize",
                selectedRole === r
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-input hover:bg-accent"
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <input type="hidden" name="role" value={selectedRole} />
      </div>

      {/* Category */}
      <div className="grid gap-3">
        <Label>{strings.employees.formCategoryLabel}</Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setSelectedCategory(c);
                if (c !== "Externo") setSelectedCompany("");
                if (!supportsGrade(c)) setSelectedGrade(null);
              }}
              className={cn(
                "px-4 py-2 rounded-full text-sm border transition-colors",
                selectedCategory === c
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-input hover:bg-accent"
              )}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
        <input type="hidden" name="category" value={selectedCategory} />
      </div>

      {/* Grade (only for Staff, Senior, Manager, Senior-Manager) */}
      {supportsGrade(selectedCategory) && (
        <div className="grid gap-3">
          <Label>{strings.employees.formGradeLabel}</Label>
          <div className="flex flex-wrap gap-2">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(selectedGrade === g ? null : g)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm border transition-colors",
                  selectedGrade === g
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-input hover:bg-accent"
                )}
              >
                {strings.employees.formGradeValue(g)}
              </button>
            ))}
          </div>
          <input type="hidden" name="grade" value={selectedGrade ?? ""} />
        </div>
      )}

      {/* Company (only for Externo) */}
      {selectedCategory === "Externo" && (
        <div className="grid gap-3">
          <Label>{strings.employees.formCompanyLabel}</Label>
          <div className="flex flex-wrap gap-2">
            {COMPANIES.map((co) => (
              <button
                key={co}
                type="button"
                onClick={() => setSelectedCompany(co)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm border transition-colors",
                  selectedCompany === co
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-input hover:bg-accent"
                )}
              >
                {co}
              </button>
            ))}
          </div>
          <input type="hidden" name="company" value={selectedCompany} />
        </div>
      )}

      {/* Cost per hour */}
      <div className="grid gap-2">
        <Label htmlFor="cost_per_hour">{strings.employees.formCostPerHourLabel}</Label>
        <Input
          id="cost_per_hour"
          name="cost_per_hour"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          defaultValue={employee.cost_per_hour ?? ""}
          className="max-w-[200px]"
        />
        <p className="text-xs text-muted-foreground">{strings.employees.formCostPerHourHint}</p>
      </div>

      {/* Weekly hours (Minor project) */}
      <div className="grid gap-2">
        <Label htmlFor="weekly_hours">{strings.employees.formWeeklyHoursLabel}</Label>
        <Input
          id="weekly_hours"
          name="weekly_hours"
          type="number"
          min="1"
          max="168"
          step="1"
          placeholder="42"
          defaultValue={employee.weekly_hours ?? 42}
          className="max-w-[200px]"
        />
        <p className="text-xs text-muted-foreground">{strings.employees.formWeeklyHoursHint}</p>
      </div>

      {/* Custom vacation days override */}
      <div className="grid gap-2">
        <Label htmlFor="custom_vacation_days">{strings.employees.formCustomVacationLabel}</Label>
        <Input
          id="custom_vacation_days"
          name="custom_vacation_days"
          type="number"
          min="0"
          step="1"
          placeholder={strings.common.noData}
          defaultValue={employee.custom_vacation_days ?? ""}
          className="max-w-[200px]"
        />
        <p className="text-xs text-muted-foreground">{strings.employees.formCustomVacationHint}</p>
      </div>

      {/* Exit date (baja) */}
      <div className="grid gap-2 border-t pt-6 mt-2">
        <Label htmlFor="exit_date">{strings.employees.formExitDateLabel}</Label>
        <div className="flex items-center gap-3 flex-wrap">
          <Input
            id="exit_date"
            name="exit_date"
            type="date"
            value={exitDate}
            onChange={(e) => setExitDate(e.target.value)}
            className="max-w-[200px]"
          />
          {exitDate && (
            <button
              type="button"
              onClick={() => setExitDate("")}
              className="text-sm text-muted-foreground underline hover:text-foreground"
            >
              {strings.employees.formExitDateClear}
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{strings.employees.formExitDateHint}</p>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? strings.common.saving : strings.common.save}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/main/employees")}
        >
          {strings.common.cancel}
        </Button>
      </div>
    </form>
  );
}
