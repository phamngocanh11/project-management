import type React from "react";
import { useState } from "react";
import { Download, FileText, Calendar, Filter } from "lucide-react";

export const ReportsPage: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  const reports = [
    {
      id: "task-summary",
      name: "Task Summary Report",
      description: "Overview of all tasks with status and priority breakdown",
      icon: FileText,
    },
    {
      id: "team-performance",
      name: "Team Performance Report",
      description: "Individual and team productivity metrics",
      icon: FileText,
    },
    {
      id: "project-progress",
      name: "Project Progress Report",
      description: "Detailed progress tracking for all projects",
      icon: FileText,
    },
    {
      id: "time-tracking",
      name: "Time Tracking Report",
      description: "Time spent on tasks and projects",
      icon: Calendar,
    },
  ];

  return (
    <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Reports</h1>
            <p className="text-muted-foreground">
              Generate and download detailed reports
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reports.map((report) => (
              <div
                key={report.id}
                className="p-6 bg-card border border-border rounded-xl hover:border-primary/50 transition-all cursor-pointer group"
                onClick={() => setSelectedReport(report.id)}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                    <report.icon size={24} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">
                      {report.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {report.description}
                    </p>
                    <div className="flex items-center gap-2">
                      <button className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg text-sm font-medium transition-colors">
                        <Download size={16} />
                        Generate Report
                      </button>
                      <button className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted text-sm transition-colors">
                        <Filter size={16} />
                        Configure
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Reports */}
          <div className="mt-8">
            <h2 className="text-xl font-semibold mb-4">Recent Reports</h2>
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left py-3 px-4 font-medium text-sm">Report Name</th>
                      <th className="text-left py-3 px-4 font-medium text-sm">Generated</th>
                      <th className="text-left py-3 px-4 font-medium text-sm">Period</th>
                      <th className="text-right py-3 px-4 font-medium text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[
                      {
                        name: "Task Summary Report",
                        date: "2025-11-19",
                        period: "Nov 1-15, 2025",
                      },
                      {
                        name: "Team Performance Report",
                        date: "2025-11-18",
                        period: "Oct 2025",
                      },
                      {
                        name: "Project Progress Report",
                        date: "2025-11-17",
                        period: "Q4 2025",
                      },
                    ].map((report, index) => (
                      <tr key={index} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-medium">{report.name}</td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {new Date(report.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {report.period}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button className="px-3 py-1 text-sm text-primary hover:underline">
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
    </div>
  );
};
