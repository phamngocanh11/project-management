import type React from "react";
import { useEffect } from "react";
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastProps {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  onClose: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({
  id,
  type,
  title,
  message,
  duration = 5000,
  onClose,
}) => {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        onClose(id);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [id, duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case "success":
        return <CheckCircle size={20} className="text-success" />;
      case "error":
        return <AlertCircle size={20} className="text-error" />;
      case "warning":
        return <AlertTriangle size={20} className="text-warning" />;
      case "info":
        return <Info size={20} className="text-primary" />;
    }
  };

  const getStyles = () => {
    switch (type) {
      case "success":
        return "border-success/50 bg-success/10";
      case "error":
        return "border-error/50 bg-error/10";
      case "warning":
        return "border-warning/50 bg-warning/10";
      case "info":
        return "border-primary/50 bg-primary/10";
    }
  };

  return (
    <div
      className={`flex items-start gap-3 p-4 border rounded-lg shadow-lg backdrop-blur-sm ${getStyles()} animate-slide-in-right`}
    >
      <div className="shrink-0 mt-0.5">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{title}</p>
        {message && (
          <p className="text-sm text-muted-foreground mt-1">{message}</p>
        )}
      </div>
      <button
        onClick={() => onClose(id)}
        className="shrink-0 p-1 hover:bg-muted rounded transition-colors"
      >
        <X size={16} />
      </button>
    </div>
  );
};
