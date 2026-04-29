import type React from "react";
import { LoginForm } from "../components/Auth/LoginForm";
import { AuthSplitLayout } from "../components/Auth/AuthSplitLayout";

export const LoginPage: React.FC = () => {
  return (
    <AuthSplitLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off on your projects."
    >
      <LoginForm />
    </AuthSplitLayout>
  );
};
