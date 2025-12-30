"use client";

import type React from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "../../hooks/useAuth";
import { authAPI } from "../../api/auth";
import { AlertCircle, Loader } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface SignupFormData {
  userName: string;
  email: string;
  password: string;
  confirmPassword: string;
  firstName?: string;
  lastName?: string;
}

export const SignupForm: React.FC = () => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupFormData>();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const password = watch("password");

  const onSubmit = async (data: SignupFormData) => {
    setLoading(true);
    setError("");
    try {
      const result = await authAPI.signup({
        userName: data.userName,
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
      });
      login(result.user, result.token);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      setError("");
      try {
        const result = await authAPI.googleAuth(tokenResponse.access_token);
        login(result.user, result.token);
        navigate("/dashboard");
      } catch (err: any) {
        setError(err.response?.data?.message || "Google signup failed");
      } finally {
        setLoading(false);
      }
    },
    onError: () => {
      setError("Google signup failed");
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="w-full max-w-md space-y-4"
    >
      {error && (
        <div className="flex items-center gap-3 p-4 bg-error/10 border border-error rounded-lg">
          <AlertCircle size={20} className="text-error" />
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      <div>
        <Label htmlFor="userName" className="block text-sm font-medium mb-2">
          Username
        </Label>
        <Input
          id="userName"
          {...register("userName", { required: "Username is required" })}
          type="text"
          placeholder="johndoe"
          className="w-full"
        />
        {errors.userName && (
          <p className="text-xs text-error mt-1">{errors.userName.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="firstName" className="block text-sm font-medium mb-2">
            First Name
          </Label>
          <Input
            id="firstName"
            {...register("firstName")}
            type="text"
            placeholder="John"
            className="w-full"
          />
        </div>
        <div>
          <Label htmlFor="lastName" className="block text-sm font-medium mb-2">
            Last Name
          </Label>
          <Input
            id="lastName"
            {...register("lastName")}
            type="text"
            placeholder="Doe"
            className="w-full"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="email" className="block text-sm font-medium mb-2">
          Email
        </Label>
        <Input
          id="email"
          {...register("email", {
            required: "Email is required",
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: "Invalid email address",
            },
          })}
          type="email"
          placeholder="you@example.com"
          className="w-full"
        />
        {errors.email && (
          <p className="text-xs text-error mt-1">{errors.email.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="password" className="block text-sm font-medium mb-2">
          Password
        </Label>
        <Input
          id="password"
          {...register("password", {
            required: "Password is required",
            minLength: {
              value: 6,
              message: "Password must be at least 6 characters",
            },
          })}
          type="password"
          placeholder="••••••"
          className="w-full"
        />
        {errors.password && (
          <p className="text-xs text-error mt-1">{errors.password.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
          Confirm Password
        </Label>
        <Input
          id="confirmPassword"
          {...register("confirmPassword", {
            required: "Please confirm your password",
            validate: (value) => value === password || "Passwords do not match",
          })}
          type="password"
          placeholder="••••••"
          className="w-full"
        />
        {errors.confirmPassword && (
          <p className="text-xs text-error mt-1">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 gradient-primary hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-background font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
      >
        {loading && <Loader size={18} className="animate-spin" />}
        {loading ? "Creating account..." : "Sign Up"}
      </Button>

      {/* Divider */}
      <div className="relative py-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border"></div>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-4 text-muted-foreground font-semibold">
            Or continue with
          </span>
        </div>
      </div>

      {/* Google Sign Up */}
      <Button
        type="button"
        onClick={() => handleGoogleSignup()}
        disabled={loading}
        variant="outline"
        className="w-full py-3.5 bg-surface border-2 border-border hover:border-primary/50 hover:bg-surface-hover text-foreground font-semibold rounded-xl transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Continue with Google
      </Button>

      <p className="text-center text-sm text-gray-600 dark:text-gray-400">
        Already have an account?{" "}
        <a
          href="/login"
          className="text-primary hover:text-primary/80 font-semibold transition-colors"
        >
          Login
        </a>
      </p>
    </form>
  );
};
