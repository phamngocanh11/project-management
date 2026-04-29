/**
 * EXAMPLE: How to use context-aware permissions correctly
 * 
 * This file demonstrates the correct way to use usePermissions hook
 * with context-based roles in a multi-tenant SaaS application.
 */

import { usePermissions } from "@/hooks/usePermissions";

// ❌ WRONG: Using usePermissions without context
function BadExample() {
  const { canEditProject, canDeleteProject } = usePermissions();
  
  // This will NOT work correctly because:
  // 1. No contextRole provided
  // 2. Permissions will always return false (safe default)
  
  return (
    <div>
      {canEditProject() && <button>Edit</button>}
      {canDeleteProject() && <button>Delete</button>}
    </div>
  );
}

// ✅ GOOD: Using usePermissions with context from API
function GoodExample({ projectId }: { projectId: string }) {
  // 1. Fetch data from API (includes userRole)
  const project = {
    id: projectId,
    name: "My Project",
    userRole: "project-manager", // ← Backend returns this
  };
  
  // 2. Pass userRole to usePermissions
  const { canEditProject, canDeleteProject, canInviteProjectMembers } = 
    usePermissions(project.userRole);
  
  // 3. Use permission checks
  return (
    <div>
      <h1>{project.name}</h1>
      
      {/* Only project-manager or higher can edit */}
      {canEditProject() && (
        <button>Edit Project</button>
      )}
      
      {/* Only project-manager or higher can delete */}
      {canDeleteProject() && (
        <button className="danger">Delete Project</button>
      )}
      
      {/* Only project-manager or higher can invite */}
      {canInviteProjectMembers() && (
        <button>Invite Members</button>
      )}
    </div>
  );
}

// ✅ EXCELLENT: Real-world example with React Query
function RealWorldExample({ taskId }: { taskId: string }) {
  // Fetch task with userRole from backend
  const { data: task, isLoading } = useQuery(
    ['task', taskId],
    async () => {
      const response = await fetch(`/api/tasks/${taskId}`);
      return response.json();
    }
  );
  
  // Pass userRole from API response
  const { 
    canEditTask, 
    canDeleteTask, 
    canAssignTask,
    canCommentOnTask 
  } = usePermissions(task?.userRole);
  
  if (isLoading) return <div>Loading...</div>;
  if (!task) return <div>Task not found</div>;
  
  return (
    <div className="task-drawer">
      <h2>{task.name}</h2>
      <p>{task.description}</p>
      
      {/* Actions based on permissions */}
      <div className="actions">
        {canEditTask() && (
          <button onClick={() => openEditModal(task)}>
            Edit Task
          </button>
        )}
        
        {canDeleteTask() && (
          <button 
            className="danger"
            onClick={() => deleteTask(task.id)}
          >
            Delete Task
          </button>
        )}
        
        {canAssignTask() && (
          <UserSelector 
            value={task.assigneeId}
            onChange={(userId) => assignTask(task.id, userId)}
          />
        )}
      </div>
      
      {/* Comments section */}
      <div className="comments">
        <h3>Comments</h3>
        {task.comments?.map(comment => (
          <Comment key={comment.id} data={comment} />
        ))}
        
        {canCommentOnTask() && (
          <CommentForm taskId={task.id} />
        )}
      </div>
    </div>
  );
}

// ✅ ADVANCED: Multiple contexts in one component
function MultiContextExample({ workspaceId, projectId }: { 
  workspaceId: string;
  projectId: string;
}) {
  // Fetch workspace with its userRole
  const { data: workspace } = useQuery(['workspace', workspaceId], 
    () => fetchWorkspace(workspaceId)
  );
  
  // Fetch project with its userRole
  const { data: project } = useQuery(['project', projectId], 
    () => fetchProject(projectId)
  );
  
  // Create separate permission checkers for each context
  const workspacePermissions = usePermissions(workspace?.userRole);
  const projectPermissions = usePermissions(project?.userRole);
  
  return (
    <div>
      {/* Workspace-level actions */}
      <section>
        <h2>Workspace: {workspace?.name}</h2>
        {workspacePermissions.canEditWorkspace() && (
          <button>Edit Workspace</button>
        )}
        {workspacePermissions.canInviteWorkspaceMembers() && (
          <button>Invite to Workspace</button>
        )}
      </section>
      
      {/* Project-level actions */}
      <section>
        <h2>Project: {project?.name}</h2>
        {projectPermissions.canEditProject() && (
          <button>Edit Project</button>
        )}
        {projectPermissions.canInviteProjectMembers() && (
          <button>Invite to Project</button>
        )}
      </section>
    </div>
  );
}

// ✅ PATTERN: Custom hook for specific entity
function useProjectPermissions(projectId: string) {
  const { data: project } = useQuery(['project', projectId], 
    () => fetchProject(projectId)
  );
  
  const permissions = usePermissions(project?.userRole);
  
  return {
    project,
    ...permissions,
    isLoading: !project,
  };
}

// Usage of custom hook
function ProjectPage({ projectId }: { projectId: string }) {
  const { 
    project, 
    canEditProject, 
    canDeleteProject,
    isLoading 
  } = useProjectPermissions(projectId);
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div>
      <h1>{project.name}</h1>
      {canEditProject() && <button>Edit</button>}
      {canDeleteProject() && <button>Delete</button>}
    </div>
  );
}

// 🎯 KEY TAKEAWAYS:
// 
// 1. ALWAYS pass contextRole from API response to usePermissions()
// 2. Backend returns userRole in workspace/project/task responses
// 3. Same user can have different roles in different contexts
// 4. Frontend permissions are for UX only - backend validates everything
// 5. Create custom hooks for common patterns (useProjectPermissions, etc.)

export {
  BadExample,
  GoodExample,
  RealWorldExample,
  MultiContextExample,
  useProjectPermissions,
  ProjectPage,
};
