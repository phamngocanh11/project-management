import type React from "react";
import { useState } from "react";
import { FolderTree } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface CreateSubProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; description: string }) => void;
  parentProjectName: string;
}

export const CreateSubProjectModal: React.FC<CreateSubProjectModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  parentProjectName,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), description: description.trim() });
      setName("");
      setDescription("");
      onClose();
    } catch (error) {
      console.error("Failed to create sub-project:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center text-background">
              <FolderTree size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl">Create Sub-project</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Under {parentProjectName}
              </p>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Create a new sub-project under {parentProjectName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subproject-name">
              Sub-project Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="subproject-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., iOS App, Backend API"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subproject-description">Description</Label>
            <Textarea
              id="subproject-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this sub-project..."
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={isSubmitting || !name.trim()}
            >
              {isSubmitting ? "Creating..." : "Create Sub-project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
