import type React from "react";
import { SignupForm } from "../components/Auth/SignupForm";

export const SignupPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <h2 className="text-2xl font-bold mb-8 text-center">
          Create Account
        </h2>
        <SignupForm />
      </div>
    </div>
  );
};
