import type React from "react";
import { LoginForm } from "../components/Auth/LoginForm";
import { Zap } from "lucide-react";

export const LoginPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-linear-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 gradient-primary rounded-2xl mb-4 shadow-xl">
            <Zap size={32} className="text-background" />
          </div>
          <h2 className="text-3xl font-bold mb-2">Sign In</h2>
          <p className="text-muted-foreground">
            Enter your credentials to continue
          </p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
          <LoginForm />
        </div>
      </div>
    </div>
  );
};
