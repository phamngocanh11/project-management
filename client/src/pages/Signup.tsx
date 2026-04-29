import type React from "react";
import { SignupForm } from "../components/Auth/SignupForm";
import { AuthSplitLayout } from "../components/Auth/AuthSplitLayout";

export const SignupPage: React.FC = () => {
  return (
    <AuthSplitLayout
      title="Sign up"
      subtitle="Join our platform to manage your tasks efficiently."
    >
      <SignupForm />
    </AuthSplitLayout>
  );
};
