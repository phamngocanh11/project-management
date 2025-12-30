"use client";

import type React from "react";
import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../hooks/useAuth";
import { profileAPI } from "../api/profile";
import {
  User as UserIcon,
  Mail,
  Camera,
  Save,
  AlertCircle,
  CheckCircle,
  Lock,
  Bell,
  Globe,
  Shield,
  Monitor,
  Smartphone,
  Calendar,
  Forward,
} from "lucide-react";

interface ProfileFormData {
  firstName: string;
  lastName: string;
  userName: string;
  pronouns: string;
  jobTitle: string;
  department: string;
  email: string;
  aboutMe: string;
}

type SettingsTab =
  | "profile"
  | "notifications"
  | "email"
  | "account"
  | "display"
  | "apps";

export const SettingsPage: React.FC = () => {
  const { user, login } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | undefined>(
    user?.avatarUrl ?? undefined
  );
  const [outOfOffice, setOutOfOffice] = useState({
    enabled: false,
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    pushNotifications: false,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile Form
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormData>({
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      userName: user?.userName || "",
      email: user?.email || "",
      pronouns: "",
      jobTitle: "",
      department: "",
      aboutMe: "",
    },
  });

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewAvatar(reader.result as string);
    };
    reader.readAsDataURL(file);

    try {
      setLoading(true);
      const result = await profileAPI.uploadAvatar(file);
      setMessage({ type: "success", text: "Avatar updated successfully!" });

      if (user) {
        login(
          { ...user, avatarUrl: result.avatarUrl },
          localStorage.getItem("token") || ""
        );
      }
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Failed to upload avatar",
      });
      setPreviewAvatar(user?.avatarUrl ?? undefined);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitProfile = async (data: ProfileFormData) => {
    try {
      setLoading(true);
      await profileAPI.updateProfile(data);
      setMessage({ type: "success", text: "Profile updated successfully!" });

      if (user) {
        login({ ...user, ...data }, localStorage.getItem("token") || "");
      }
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Failed to update profile",
      });
    } finally {
      setLoading(false);
    }
  };

  const settingsMenu = [
    { id: "profile" as SettingsTab, label: "Profile", icon: UserIcon },
    { id: "notifications" as SettingsTab, label: "Notifications", icon: Bell },
    { id: "email" as SettingsTab, label: "Email Forwarding", icon: Forward },
    { id: "account" as SettingsTab, label: "Account", icon: Lock },
    { id: "display" as SettingsTab, label: "Display", icon: Monitor },
    { id: "apps" as SettingsTab, label: "Apps", icon: Smartphone },
  ];

  return (
    <div className="max-w-5xl mx-auto p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-1">Settings</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Manage your account settings and preferences
            </p>
          </div>

          {/* Tabs Navigation */}
          <div className="border-b border-border mb-8">
            <div className="flex gap-1 overflow-x-auto">
              {settingsMenu.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap ${
                      isActive
                        ? "border-primary text-primary font-medium"
                        : "border-transparent text-gray-600 dark:text-gray-400 hover:text-foreground hover:border-gray-300"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div>
            {/* Message Banner */}
            {message && (
              <div
                className={`flex items-center gap-3 p-4 rounded-lg mb-6 ${
                  message.type === "success"
                    ? "bg-success/10 text-success"
                    : "bg-error/10 text-error"
                }`}
              >
                {message.type === "success" ? (
                  <CheckCircle size={20} />
                ) : (
                  <AlertCircle size={20} />
                )}
                <span>{message.text}</span>
              </div>
            )}

            {/* Profile Tab */}
            {activeTab === "profile" && (
              <div className="space-y-8">
                <div>
                  <h2 className="text-xl font-bold mb-2">Profile</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Manage your personal information
                  </p>
                </div>

                <form
                  onSubmit={handleSubmitProfile(onSubmitProfile)}
                  className="space-y-6"
                >
                  {/* Avatar Upload */}
                  <div>
                    <label className="block text-sm font-semibold mb-3">
                      Your photo
                    </label>
                    <div className="flex items-center gap-6">
                      <div className="relative group">
                        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-border bg-surface">
                          {previewAvatar ? (
                            <img
                              src={previewAvatar}
                              alt="Avatar"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-primary/10">
                              <UserIcon size={32} className="text-primary" />
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleAvatarClick}
                          className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Camera size={24} className="text-white" />
                        </button>
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={handleAvatarClick}
                          className="px-4 py-2 border border-border rounded-lg hover:bg-surface-hover transition-colors mb-2"
                        >
                          Upload your photo
                        </button>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          Photos help your teammates recognize you
                        </p>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Your full name
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                          First name
                        </label>
                        <input
                          {...registerProfile("firstName")}
                          placeholder="First name"
                          className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                          Last name
                        </label>
                        <input
                          {...registerProfile("lastName")}
                          placeholder="Last name"
                          className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pronouns */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Pronouns
                    </label>
                    <input
                      {...registerProfile("pronouns")}
                      placeholder="Third-person pronouns (e.g. she/her/hers)"
                      className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Job Title */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Job title
                    </label>
                    <input
                      {...registerProfile("jobTitle")}
                      placeholder="e.g. Product Manager"
                      className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Department */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Department or team
                    </label>
                    <input
                      {...registerProfile("department")}
                      placeholder="e.g. Engineering"
                      className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Email
                    </label>
                    <input
                      {...registerProfile("email")}
                      type="email"
                      disabled
                      className="w-full px-4 py-2.5 bg-surface border border-border rounded-lg text-gray-600 dark:text-gray-400 cursor-not-allowed"
                    />
                  </div>

                  {/* About Me */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      About me
                    </label>
                    <textarea
                      {...registerProfile("aboutMe")}
                      rows={4}
                      placeholder="I usually work from 9am-5pm. Feel free to assign me a task with a due date anytime. Also, I love dogs!"
                      className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                    />
                  </div>

                  {/* Out of Office */}
                  <div className="border-t border-border pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-semibold">
                          Set out of office
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          Let your team know when you're away
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={outOfOffice.enabled}
                          onChange={(e) =>
                            setOutOfOffice({
                              ...outOfOffice,
                              enabled: e.target.checked,
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    {outOfOffice.enabled && (
                      <div className="space-y-4 bg-surface p-4 rounded-lg">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium mb-2">
                              First day
                            </label>
                            <input
                              type="date"
                              value={outOfOffice.startDate}
                              onChange={(e) =>
                                setOutOfOffice({
                                  ...outOfOffice,
                                  startDate: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-2">
                              Last day
                            </label>
                            <input
                              type="date"
                              value={outOfOffice.endDate}
                              onChange={(e) =>
                                setOutOfOffice({
                                  ...outOfOffice,
                                  endDate: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm"
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={outOfOffice.pushNotifications}
                            onChange={(e) =>
                              setOutOfOffice({
                                ...outOfOffice,
                                pushNotifications: e.target.checked,
                              })
                            }
                            className="w-4 h-4 text-primary rounded"
                          />
                          <span className="text-sm">
                            Send push notifications while I'm away
                          </span>
                        </label>

                        <div className="pt-3 border-t border-border">
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                            Preview
                          </p>
                          <div className="flex items-center gap-3 p-3 bg-background rounded-lg">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <UserIcon size={20} className="text-primary" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {user?.firstName} {user?.lastName}
                              </p>
                              <p className="text-xs text-gray-600 dark:text-gray-400">
                                (away through today)
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save size={18} />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === "notifications" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold mb-2">Notifications</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Choose how you want to be notified
                  </p>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 bg-surface rounded-lg cursor-pointer hover:bg-surface-hover transition-colors">
                    <div>
                      <p className="font-medium">Email Notifications</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Receive email updates about your tasks
                      </p>
                    </div>
                    <input type="checkbox" className="w-5 h-5" defaultChecked />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-surface rounded-lg cursor-pointer hover:bg-surface-hover transition-colors">
                    <div>
                      <p className="font-medium">Task Assignments</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Get notified when assigned to tasks
                      </p>
                    </div>
                    <input type="checkbox" className="w-5 h-5" defaultChecked />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-surface rounded-lg cursor-pointer hover:bg-surface-hover transition-colors">
                    <div>
                      <p className="font-medium">Comments & Mentions</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Get notified when someone mentions you
                      </p>
                    </div>
                    <input type="checkbox" className="w-5 h-5" defaultChecked />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-surface rounded-lg cursor-pointer hover:bg-surface-hover transition-colors">
                    <div>
                      <p className="font-medium">Project Updates</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Get notified about project changes
                      </p>
                    </div>
                    <input type="checkbox" className="w-5 h-5" defaultChecked />
                  </label>
                </div>
              </div>
            )}

            {/* Email Forwarding Tab */}
            {activeTab === "email" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold mb-2">Email Forwarding</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Create tasks by email
                  </p>
                </div>

                <div className="p-6 bg-surface rounded-lg border border-border">
                  <div className="flex items-start gap-4">
                    <Forward size={24} className="text-primary mt-1" />
                    <div>
                      <h3 className="font-medium mb-2">
                        Your forwarding address
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                        Forward emails to this address to create tasks
                      </p>
                      <div className="flex items-center gap-3">
                        <code className="px-4 py-2 bg-background border border-border rounded-lg text-sm">
                          {user?.userName}@tasks.example.com
                        </code>
                        <button className="px-4 py-2 border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm">
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Account Tab */}
            {activeTab === "account" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold mb-2">Account</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Manage your account security
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-surface rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Password</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Last changed 30 days ago
                        </p>
                      </div>
                      <button className="px-4 py-2 border border-border rounded-lg hover:bg-surface-hover transition-colors">
                        Change
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-surface rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Two-factor Authentication</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Add extra security to your account
                        </p>
                      </div>
                      <button className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                        Enable
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-error/10 rounded-lg border border-error/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-error">Delete Account</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Permanently delete your account and all data
                        </p>
                      </div>
                      <button className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors">
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Display Tab */}
            {activeTab === "display" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold mb-2">Display</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Customize how you see content
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-3">
                      Language
                    </label>
                    <select className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
                      <option>English</option>
                      <option>Tiếng Việt</option>
                      <option>日本語</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-3">
                      Timezone
                    </label>
                    <select className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
                      <option>UTC +7 (Asia/Ho Chi Minh)</option>
                      <option>UTC +0 (GMT)</option>
                      <option>UTC -5 (EST)</option>
                      <option>UTC -8 (PST)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-3">
                      First day of week
                    </label>
                    <select className="w-full px-4 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
                      <option>Monday</option>
                      <option>Sunday</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Apps Tab */}
            {activeTab === "apps" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold mb-2">Apps</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Connect third-party applications
                  </p>
                </div>

                <div className="text-center py-12">
                  <Smartphone
                    size={48}
                    className="mx-auto text-gray-400 mb-4"
                  />
                  <p className="text-gray-600 dark:text-gray-400">
                    No apps connected yet
                  </p>
                  <button className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                    Browse Apps
                  </button>
                </div>
              </div>
            )}
          </div>
    </div>
  );
};
