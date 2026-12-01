"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { OFFICE_LABELS, type Office } from "@/lib/holidays";
import {
  CATEGORY_LABELS,
  GRADES,
  PROFILE_CATEGORIES,
  formatCategoryWithGrade,
  supportsGrade,
  type Category,
} from "@/lib/categories";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { updateMyProfile } from "@/app/main/profile/actions";

type Props = {
  employee: {
    id: string;
    name: string;
    email: string;
    office: string;
    category: string;
    grade: number | null;
    company: string | null;
  };
  isImpersonating?: boolean;
};

const OFFICES = Object.entries(OFFICE_LABELS) as [Office, string][];

export function ProfileForm({ employee, isImpersonating = false }: Props) {
  const isExternal = employee.category === "Externo";
  const isReadOnly = isExternal || isImpersonating;

  const [name, setName] = useState(employee.name);
  const [selectedOffice, setSelectedOffice] = useState(employee.office);
  const [selectedCategory, setSelectedCategory] = useState(employee.category);
  const [selectedGrade, setSelectedGrade] = useState<number | null>(
    supportsGrade(employee.category) ? employee.grade : null
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showGradeSelector = supportsGrade(selectedCategory);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly) return;

    setError(null);
    setSuccess(null);

    if (!name.trim()) {
      setError(strings.profile.errorNameRequired);
      return;
    }

    if (supportsGrade(selectedCategory) && (selectedGrade == null || !(GRADES as readonly number[]).includes(selectedGrade))) {
      setError(strings.profile.errorInvalidGrade);
      return;
    }

    startTransition(async () => {
      const result = await updateMyProfile({
        name,
        office: selectedOffice,
        category: selectedCategory,
        grade: supportsGrade(selectedCategory) ? selectedGrade : null,
      });

      if (result?.error) {
        setError(result.error);
        return;
      }

      setSuccess(strings.profile.saved);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-xl">
      {isExternal && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          <p className="font-semibold">{strings.profile.externalReadOnlyTitle}</p>
          <p className="mt-1 text-xs opacity-90">{strings.profile.externalReadOnlyNotice}</p>
        </div>
      )}

      {isImpersonating && !isExternal && (
        <div className="rounded-lg border border-blue-500/40 bg-blue-500/10 px-4 py-3 text-sm text-blue-800 dark:text-blue-200">
          {strings.profile.impersonatingNotice}
        </div>
      )}

      {/* Name */}
      <div className="grid gap-2">
        <Label htmlFor="profile-name">{strings.profile.nameLabel}</Label>
        <Input
          id="profile-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
            setSuccess(null);
          }}
          placeholder={strings.profile.namePlaceholder}
          required
          disabled={isReadOnly || isPending}
          className={cn(isReadOnly && "bg-muted cursor-not-allowed")}
        />
      </div>

      {/* Email (read-only) */}
      <div className="grid gap-2">
        <Label htmlFor="profile-email">{strings.profile.emailLabel}</Label>
        <Input
          id="profile-email"
          type="email"
          value={employee.email}
          readOnly
          className="bg-muted cursor-not-allowed"
        />
        <p className="text-xs text-muted-foreground">
          {strings.profile.emailReadOnly}
        </p>
      </div>

      {/* Office */}
      <div className="grid gap-3">
        <Label>{strings.profile.officeLabel}</Label>
        <div className="flex flex-wrap gap-2">
          {OFFICES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={isReadOnly || isPending}
              onClick={() => {
                setSelectedOffice(value);
                setError(null);
                setSuccess(null);
              }}
              className={cn(
                "px-4 py-2 rounded-full text-sm border transition-colors",
                selectedOffice === value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-input hover:bg-accent",
                isReadOnly && "opacity-75 cursor-not-allowed hover:bg-transparent"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Label>{strings.profile.categoryLabel}</Label>
          <Badge variant="secondary">
            {strings.profile.currentCategoryLabel}{" "}
            {formatCategoryWithGrade(selectedCategory, selectedGrade)}
          </Badge>
        </div>

        {isExternal ? (
          <div className="flex flex-wrap gap-2">
            <span className="px-4 py-2 rounded-full text-sm border bg-primary text-primary-foreground border-primary opacity-80">
              {CATEGORY_LABELS[employee.category as Category] ?? employee.category}
            </span>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {PROFILE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  disabled={isReadOnly || isPending}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setError(null);
                    setSuccess(null);
                  }}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm border transition-colors",
                    selectedCategory === cat
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-input hover:bg-accent",
                    isReadOnly && "opacity-75 cursor-not-allowed hover:bg-transparent"
                  )}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {strings.profile.categoryHint}
            </p>
          </>
        )}
      </div>

      {/* Company (read-only for Externo) */}
      {isExternal && employee.company && (
        <div className="grid gap-2">
          <Label htmlFor="profile-company">{strings.profile.companyLabel}</Label>
          <Input
            id="profile-company"
            value={employee.company}
            readOnly
            className="bg-muted cursor-not-allowed"
          />
        </div>
      )}

      {/* Grade (1..4 inside Staff, Senior, Manager, Senior-Manager) */}
      {showGradeSelector && !isExternal && (
        <div className="grid gap-3">
          <Label>{strings.profile.gradeLabel}</Label>
          <div className="flex flex-wrap gap-2">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                disabled={isReadOnly || isPending}
                onClick={() => {
                  setSelectedGrade(g);
                  setError(null);
                  setSuccess(null);
                }}
                className={cn(
                  "px-4 py-2 rounded-full text-sm border transition-colors",
                  selectedGrade === g
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-input hover:bg-accent",
                  isReadOnly && "opacity-75 cursor-not-allowed hover:bg-transparent"
                )}
              >
                {strings.profile.gradeOption(g)}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {strings.profile.gradeHint}
          </p>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-emerald-600">{success}</p>}

      {!isReadOnly && (
        <div>
          <Button type="submit" disabled={isPending}>
            {isPending ? strings.common.saving : strings.common.save}
          </Button>
        </div>
      )}
    </form>
  );
}
