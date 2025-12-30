import type React from "react";
import { useState, useEffect } from "react";
import { Save, Plus, Trash2, Users, Shield, Settings as SettingsIcon } from "lucide-react";
import type { Project } from "../../types";
import { projectAPI } from "../../api/workspaces";

interface ProjectSettingsProps {
  project: Project;
  onUpdate: (updates: Partial<Project>) => void;
}

type SettingsTab = "general" | "members" | "permissions";

interface StatusAndImportanceData {
  taskGroupStatus: { id: string; name: string; color?: string; backgroundColor?: string };
  projectGroupStatus: { id: string; name: string; color?: string; backgroundColor?: string };
  groupImportance: { id: string; name: string };
  taskStatuses: Array<{ id: string; name: string; color?: string; backgroundColor?: string; index: number }>;
  projectStatuses: Array<{ id: string; name: string; color?: string; backgroundColor?: string; index: number }>;
  importanceLevels: Array<{ id: string; name: string; color?: string; backgroundColor?: string; index: number }>;
}

export const ProjectSettings: React.FC<ProjectSettingsProps> = ({
  project,
  onUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const [statusAndImportanceData, setStatusAndImportanceData] = useState<StatusAndImportanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (project?.id) {
      const loadStatusAndImportance = async () => {
        try {
          setLoading(true);
          const data = await projectAPI.getStatusAndImportanceGroups(project.id);
          setStatusAndImportanceData(data);
        } catch (err) {
          console.error("Failed to load status and importance groups:", err);
        } finally {
          setLoading(false);
        }
      };
      loadStatusAndImportance();
    }
  }, [project?.id]);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description || "");
  }, [project]);

  const handleSave = () => {
    onUpdate({ name, description });
  };

  const tabs = [
    { id: "general", label: "General", icon: SettingsIcon },
    { id: "members", label: "Members", icon: Users },
    { id: "permissions", label: "Permissions", icon: Shield },
  ];

  return (
    <div className="max-w-4xl">
      <div className="border-b border-border mb-6">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as SettingsTab)}
              className={`pb-3 px-2 font-medium transition-colors relative flex items-center gap-2 ${
                activeTab === tab.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "general" && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4">Project Information</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Project Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary resize-none"
                  rows={3}
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : statusAndImportanceData ? (
            <>
              <div className="bg-card border border-border rounded-lg p-6">
                <h3 className="font-semibold mb-2">Task Status Group</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {statusAndImportanceData.taskGroupStatus.name}
                </p>
                <h4 className="text-sm font-medium mb-3">Task Statuses</h4>
                <div className="space-y-2">
                  {statusAndImportanceData.taskStatuses.map((status) => (
                    <div
                      key={status.id}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      style={{
                        borderLeft: status.color ? `3px solid ${status.color}` : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span>{status.name}</span>
                        {status.color && (
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">Index: {status.index}</span>
                    </div>
                  ))}
                  {statusAndImportanceData.taskStatuses.length === 0 && (
                    <p className="text-sm text-muted-foreground py-2">No task statuses configured</p>
                  )}
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-6">
                <h3 className="font-semibold mb-2">Project Status Group</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {statusAndImportanceData.projectGroupStatus.name}
                </p>
                <h4 className="text-sm font-medium mb-3">Project Statuses</h4>
                <div className="space-y-2">
                  {statusAndImportanceData.projectStatuses.map((status) => (
                    <div
                      key={status.id}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      style={{
                        borderLeft: status.color ? `3px solid ${status.color}` : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span>{status.name}</span>
                        {status.color && (
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">Index: {status.index}</span>
                    </div>
                  ))}
                  {statusAndImportanceData.projectStatuses.length === 0 && (
                    <p className="text-sm text-muted-foreground py-2">No project statuses configured</p>
                  )}
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-6">
                <h3 className="font-semibold mb-2">Importance Group</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {statusAndImportanceData.groupImportance.name}
                </p>
                <h4 className="text-sm font-medium mb-3">Importance Levels</h4>
                <div className="space-y-2">
                  {statusAndImportanceData.importanceLevels.map((importance) => (
                    <div
                      key={importance.id}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      style={{
                        borderLeft: importance.color ? `3px solid ${importance.color}` : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span>{importance.name}</span>
                        {importance.color && (
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: importance.color }}
                          />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">Index: {importance.index}</span>
                    </div>
                  ))}
                  {statusAndImportanceData.importanceLevels.length === 0 && (
                    <p className="text-sm text-muted-foreground py-2">No importance levels configured</p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-card border border-border rounded-lg p-6">
              <p className="text-sm text-muted-foreground">Failed to load status and importance groups</p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors"
            >
              <Save size={18} />
              Save Changes
            </button>
          </div>
        </div>
      )}

      {activeTab === "members" && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Project Members</h3>
              <button className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors">
                <Plus size={18} />
                Invite Member
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              Manage who has access to this project and their roles.
            </p>
          </div>
        </div>
      )}

      {activeTab === "permissions" && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4">Role Permissions</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Configure what each role can do in this project.
            </p>
            <div className="space-y-4">
              {["Project Manager", "Project Member", "Viewer"].map((role) => (
                <div key={role} className="p-4 bg-muted/30 rounded-lg">
                  <p className="font-medium mb-2">{role}</p>
                  <div className="space-y-2 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" defaultChecked />
                      <span>View tasks</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" defaultChecked={role !== "Viewer"} />
                      <span>Create tasks</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" defaultChecked={role === "Project Manager"} />
                      <span>Delete tasks</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" defaultChecked={role === "Project Manager"} />
                      <span>Manage members</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
