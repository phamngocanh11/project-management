import type React from "react";
import { useState, useEffect } from "react";
import { Save, Plus, Users, Settings as SettingsIcon } from "lucide-react";
import type { Project } from "../../types";

interface ProjectSettingsProps {
  project: Project;
  onUpdate: (updates: Partial<Project>) => Promise<void> | void;
  onOpenInviteMember?: () => void;
}

type SettingsTab = "general" | "members";

export const ProjectSettings: React.FC<ProjectSettingsProps> = ({
  project,
  onUpdate,
  onOpenInviteMember,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const [status, setStatus] = useState<Project["status"]>(project.status);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description || "");
    setStatus(project.status);
  }, [project]);

  const handleSave = async () => {
    if (!name.trim()) {
      setSaveMessage({ type: "error", text: "Project name is required." });
      return;
    }

    try {
      setIsSaving(true);
      setSaveMessage(null);
      await onUpdate({ name: name.trim(), description: description.trim(), status });
      setSaveMessage({ type: "success", text: "Project settings updated successfully." });
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update project settings." });
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: "general", label: "General", icon: SettingsIcon },
    { id: "members", label: "Members", icon: Users },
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
              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Project["status"])}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary"
                >
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
          </div>

          {saveMessage && (
            <div
              className={`rounded-lg border px-4 py-3 text-sm ${
                saveMessage.type === "success"
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-error/30 bg-error/10 text-error"
              }`}
            >
              {saveMessage.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors disabled:opacity-60"
            >
              <Save size={18} />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {activeTab === "members" && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Project Members</h3>
              <button
                type="button"
                onClick={() => onOpenInviteMember?.()}
                className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors"
              >
                <Plus size={18} />
                Invite Member
              </button>
            </div>
            <div className="space-y-3">
              {project.members?.length ? (
                project.members.map((member) => {
                  const displayName = member.user
                    ? member.user.firstName && member.user.lastName
                      ? `${member.user.firstName} ${member.user.lastName}`
                      : member.user.userName
                    : member.userId;
                  return (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{displayName}</p>
                        <p className="text-xs text-muted-foreground">
                          {member.user?.email || "No email"}
                        </p>
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                        {member.projectRole}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">No members yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
