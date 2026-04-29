"use client";

import type React from "react";
import { cn } from "@/lib/utils";
import authHeroImage from "@/assets/images/2.png";

interface AuthSplitLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  title,
  subtitle,
  children,
}) => {
  return (
    <div className="grid min-h-screen lg:grid-cols-[3fr_2fr]">
      {/* Left — 60%: chỉ ảnh, full nét */}
      <aside
        className={cn(
          "relative hidden min-h-screen overflow-hidden lg:block",
          "bg-slate-50"
        )}
      >
        <img
          src={authHeroImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </aside>

      {/* Right — 40% form */}
      <main className="flex min-h-screen flex-col bg-white">
        <div
          className={cn(
            "flex flex-1 flex-col justify-center",
            "px-6 py-10 sm:px-10 sm:py-12",
            "lg:px-12 lg:py-14 xl:px-16 xl:py-20"
          )}
        >
          <div className="mx-auto w-full max-w-[420px]">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              {subtitle}
            </p>

            <div className="mt-10">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
};
