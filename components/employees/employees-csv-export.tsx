"use client";

import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";

export type EmployeeCsvRow = {
  name: string;
  email: string;
  skills: string;
  category: string;
  level: string;
  externalCompany: string;
  hourlyRate: string;
};

type Props = {
  rows: EmployeeCsvRow[];
};

export function EmployeesCsvExport({ rows }: Props) {
  const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const downloadCsv = () => {
    const headers = [
      strings.employees.csvColName,
      strings.employees.csvColEmail,
      strings.employees.csvColSkills,
      strings.employees.csvColCategory,
      strings.employees.csvColLevel,
      strings.employees.csvColCompany,
      strings.employees.csvColHourlyRate,
    ];

    const csvRows = rows.map((row) =>
      [
        escapeCsv(row.name),
        escapeCsv(row.email),
        escapeCsv(row.skills),
        escapeCsv(row.category),
        escapeCsv(row.level),
        escapeCsv(row.externalCompany),
        escapeCsv(row.hourlyRate),
      ].join(",")
    );

    const csv = "\uFEFF" + [headers.map(escapeCsv).join(","), ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `empleados-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Button variant="outline" size="sm" onClick={downloadCsv} disabled={rows.length === 0}>
      <DownloadIcon className="size-3.5 mr-1.5" />
      {strings.employees.exportCsv}
    </Button>
  );
}
