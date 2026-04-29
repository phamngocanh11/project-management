"use client";

import { useState, useRef, useEffect } from "react";
import type { FC, ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../hooks/useAuth";
import { profileAPI } from "../api/profile";
import {
  User as UserIcon,
  Camera,
  Save,
  AlertCircle,
  CheckCircle,
  Lock,
  Bell,
  Shield,
  Eye,
  EyeOff,
  Briefcase,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface ProfileFormData {
  firstName: string;
  lastName: string;
  bio: string;
  jobTitle: string;
  department: string;
}

interface PasswordFormData {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

type SettingsTab = "profile" | "notifications" | "account";

const PROFILE_FORM_ID = "settings-profile-form";

export const SettingsPage: FC = () => {
  const { user, login } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | undefined>(
    user?.avatarUrl ?? undefined,
  );
  const [notificationSettings, setNotificationSettings] = useState({
    taskAssigned: true,
    taskUpdated: true,
    commentMention: true,
    projectUpdates: true,
  });
  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    reset: resetProfileForm,
    formState: { isDirty: isProfileDirty },
  } = useForm<ProfileFormData>({
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      bio: user?.bio || "",
      jobTitle: user?.jobTitle || "",
      department: user?.department || "",
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPasswordForm,
  } = useForm<PasswordFormData>();

  useEffect(() => {
    if (!user) return;
    resetProfileForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      bio: user.bio || "",
      jobTitle: user.jobTitle || "",
      department: user.department || "",
    });
  }, [user, resetProfileForm]);

  useEffect(() => {
    setPreviewAvatar(user?.avatarUrl ?? undefined);
  }, [user?.avatarUrl]);

  const updateLocalUser = (updates: Partial<NonNullable<typeof user>>) => {
    const token = localStorage.getItem("token") || "";
    if (user && token) {
      login({ ...user, ...updates }, token);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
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
      setPreviewAvatar(result.avatarUrl);
      setMessage({ type: "success", text: "Avatar updated successfully!" });
      updateLocalUser({ avatarUrl: result.avatarUrl });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to upload avatar",
      });
      setPreviewAvatar(user?.avatarUrl ?? undefined);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitProfile = async (data: ProfileFormData) => {
    try {
      setLoading(true);
      const updatedUser = await profileAPI.updateProfile(data);
      setMessage({ type: "success", text: "Profile updated successfully!" });
      updateLocalUser({
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        bio: updatedUser.bio,
        jobTitle: updatedUser.jobTitle,
        department: updatedUser.department,
      });
      resetProfileForm({
        firstName: updatedUser.firstName || "",
        lastName: updatedUser.lastName || "",
        bio: updatedUser.bio || "",
        jobTitle: updatedUser.jobTitle || "",
        department: updatedUser.department || "",
      });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to update profile",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDiscardProfile = () => {
    if (!user) return;
    resetProfileForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      bio: user.bio || "",
      jobTitle: user.jobTitle || "",
      department: user.department || "",
    });
    setMessage(null);
  };

  const onSubmitPassword = async (data: PasswordFormData) => {
    if (data.newPassword !== data.confirmPassword) {
      setMessage({ type: "error", text: "Confirm password does not match." });
      return;
    }

    try {
      setLoading(true);
      await profileAPI.changePassword(data.oldPassword, data.newPassword);
      setMessage({ type: "success", text: "Password changed successfully!" });
      resetPasswordForm();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to change password",
      });
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-background dark:text-foreground";

  const readOnlyInputClass =
    "w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400";

  const settingsMenu = [
    { id: "profile" as SettingsTab, label: "Profile", icon: UserIcon },
    { id: "notifications" as SettingsTab, label: "Notifications", icon: Bell },
    { id: "account" as SettingsTab, label: "Account", icon: Lock },
  ];

  return (
    <div className="relative mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-muted-foreground">
          Manage your account and preferences
        </p>
      </div>

      <div className="mb-8 border-b border-slate-200 dark:border-border">
        <div className="flex gap-1 overflow-x-auto">
          {settingsMenu.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm transition-colors",
                  isActive
                    ? "border-blue-600 font-medium text-blue-600"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:text-muted-foreground dark:hover:text-foreground",
                )}
              >
                <Icon size={18} strokeWidth={1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {message && (
        <div
          className={cn(
            "mb-6 flex items-center gap-3 rounded-lg p-4",
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200",
          )}
        >
          {message.type === "success" ? (
            <CheckCircle size={20} strokeWidth={1.5} />
          ) : (
            <AlertCircle size={20} strokeWidth={1.5} />
          )}
          <span className="text-sm">{message.text}</span>
        </div>
      )}

      {/* Shared form width baseline */}
      <div className="max-w-[720px]">
        {activeTab === "profile" && (
          <div className="space-y-8">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-foreground">
                Profile
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-muted-foreground">
                Manage your personal information
              </p>
            </div>

            <form
              id={PROFILE_FORM_ID}
              onSubmit={handleSubmitProfile(onSubmitProfile)}
              className="space-y-8"
            >
              <div>
                <Label className="text-slate-700 dark:text-foreground">
                  Photo
                </Label>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={handleAvatarClick}
                    className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-slate-100 bg-surface text-left shadow-sm dark:border-slate-700"
                  >
                    {previewAvatar ? (
                      <img
                        src={previewAvatar}
                        alt=""
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={() => setPreviewAvatar(undefined)}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-primary/10">
                        <UserIcon
                          size={32}
                          className="text-primary"
                          strokeWidth={1.5}
                        />
                      </div>
                    )}
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 rounded-full bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                      <Camera
                        size={20}
                        className="text-white"
                        strokeWidth={1.5}
                      />
                      <span className="text-[11px] font-medium text-white">
                        Change
                      </span>
                    </div>
                  </button>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">
                      JPG, GIF or PNG. Max 1MB recommended.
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="firstName"
                    className="text-slate-700 dark:text-foreground"
                  >
                    First name
                  </Label>
                  <input
                    id="firstName"
                    {...registerProfile("firstName")}
                    placeholder="First name"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="lastName"
                    className="text-slate-700 dark:text-foreground"
                  >
                    Last name
                  </Label>
                  <input
                    id="lastName"
                    {...registerProfile("lastName")}
                    placeholder="Last name"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="jobTitle"
                    className="flex items-center gap-2 text-slate-700 dark:text-foreground"
                  >
                    <span className="text-slate-400">
                      <UserIcon
                        size={14}
                        strokeWidth={1.5}
                        className="inline"
                      />
                    </span>
                    Job title
                  </Label>
                  <input
                    id="jobTitle"
                    {...registerProfile("jobTitle")}
                    placeholder="e.g. Project Manager"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="department"
                    className="flex items-center gap-2 text-slate-700 dark:text-foreground"
                  >
                    <Building2
                      size={14}
                      strokeWidth={1.5}
                      className="shrink-0 text-slate-400"
                    />
                    Department
                  </Label>
                  <input
                    id="department"
                    {...registerProfile("department")}
                    placeholder="e.g. Product Team"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="username-ro"
                  className="text-slate-700 dark:text-foreground"
                >
                  Username
                </Label>
                <input
                  id="username-ro"
                  value={user?.userName || ""}
                  disabled
                  readOnly
                  className={readOnlyInputClass}
                />
                <p className="text-xs text-slate-400">
                  Username can’t be changed.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="email-ro"
                  className="text-slate-700 dark:text-foreground"
                >
                  Email
                </Label>
                <input
                  id="email-ro"
                  value={user?.email || ""}
                  disabled
                  readOnly
                  className={readOnlyInputClass}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="bio"
                  className="text-slate-700 dark:text-foreground"
                >
                  Bio
                </Label>
                <textarea
                  id="bio"
                  {...registerProfile("bio")}
                  rows={4}
                  placeholder="Write a short introduction for your teammates."
                  className={cn(inputClass, "resize-none")}
                />
              </div>
            </form>
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-foreground">
                Notifications
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-muted-foreground">
                Choose how you want to be notified
              </p>
            </div>

            <div className="space-y-3">
              {(
                [
                  {
                    key: "projectUpdates" as const,
                    title: "Email notifications",
                    desc: "Receive summary emails about your workspaces",
                  },
                  {
                    key: "taskAssigned" as const,
                    title: "Task assignments",
                    desc: "Get notified when assigned to tasks",
                  },
                  {
                    key: "commentMention" as const,
                    title: "Comments & mentions",
                    desc: "Get notified when someone mentions you",
                  },
                  {
                    key: "taskUpdated" as const,
                    title: "Project updates",
                    desc: "Get notified about project changes",
                  },
                ] as const
              ).map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-card"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-foreground">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-muted-foreground">
                      {row.desc}
                    </p>
                  </div>
                  <Switch
                    checked={notificationSettings[row.key]}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        [row.key]: checked,
                      }))
                    }
                    aria-label={row.title}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "account" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-foreground">
                Account
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-muted-foreground">
                Manage your account security
              </p>
            </div>

            <form
              onSubmit={handleSubmitPassword(onSubmitPassword)}
              className="max-w-[400px] space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="old-pw">Current password</Label>
                <div className="relative">
                  <input
                    id="old-pw"
                    type={showOldPw ? "text" : "password"}
                    {...registerPassword("oldPassword", { required: true })}
                    className={cn(inputClass, "pr-11")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showOldPw ? "Hide password" : "Show password"}
                  >
                    {showOldPw ? (
                      <EyeOff size={18} strokeWidth={1.5} />
                    ) : (
                      <Eye size={18} strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-pw">New password</Label>
                <div className="relative">
                  <input
                    id="new-pw"
                    type={showNewPw ? "text" : "password"}
                    {...registerPassword("newPassword", {
                      required: true,
                      minLength: 6,
                    })}
                    className={cn(inputClass, "pr-11")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showNewPw ? "Hide password" : "Show password"}
                  >
                    {showNewPw ? (
                      <EyeOff size={18} strokeWidth={1.5} />
                    ) : (
                      <Eye size={18} strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-pw">Confirm new password</Label>
                <div className="relative">
                  <input
                    id="confirm-pw"
                    type={showConfirmPw ? "text" : "password"}
                    {...registerPassword("confirmPassword", { required: true })}
                    className={cn(inputClass, "pr-11")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={
                      showConfirmPw ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPw ? (
                      <EyeOff size={18} strokeWidth={1.5} />
                    ) : (
                      <Eye size={18} strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Shield size={16} strokeWidth={1.5} />
                  {loading ? "Updating…" : "Update password"}
                </Button>
              </div>
            </form>

            <div className="max-w-[720px] rounded-xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-card">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900 dark:text-foreground">
                    Two-factor authentication
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-muted-foreground">
                    Not available in this version yet.
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-muted dark:text-muted-foreground">
                  Planned
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Fixed save bar — profile only, when dirty */}
      {activeTab === "profile" && isProfileDirty && (
        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/80 bg-background/95 px-4 py-3 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-border dark:shadow-none">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600 dark:text-muted-foreground">
              You have unsaved changes
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleDiscardProfile}
              >
                Discard
              </Button>
              <Button
                type="submit"
                form={PROFILE_FORM_ID}
                disabled={loading}
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save size={16} strokeWidth={1.5} />
                    Save changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
