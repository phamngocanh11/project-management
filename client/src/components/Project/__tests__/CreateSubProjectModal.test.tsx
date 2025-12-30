import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateSubProjectModal } from '../CreateSubProjectModal';

describe('CreateSubProjectModal Component', () => {
  it('does not render when closed', () => {
    const { container } = render(
      <CreateSubProjectModal
        isOpen={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        parentProjectName="Parent Project"
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders when open', () => {
    render(
      <CreateSubProjectModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        parentProjectName="Parent Project"
      />
    );

    expect(screen.getByText('Create Sub-project')).toBeInTheDocument();
    expect(screen.getByText('Under Parent Project')).toBeInTheDocument();
  });

  it('submits form with valid data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onClose = vi.fn();

    render(
      <CreateSubProjectModal
        isOpen={true}
        onClose={onClose}
        onSubmit={onSubmit}
        parentProjectName="Parent Project"
      />
    );

    const nameInput = screen.getByLabelText(/sub-project name/i);
    const descInput = screen.getByLabelText(/description/i);
    const submitButton = screen.getByRole('button', { name: /create sub-project/i });

    await user.type(nameInput, 'iOS App');
    await user.type(descInput, 'iOS specific features');
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'iOS App',
        description: 'iOS specific features',
      });
    });
  });

  it('disables submit button when name is empty', () => {
    render(
      <CreateSubProjectModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        parentProjectName="Parent Project"
      />
    );

    const submitButton = screen.getByRole('button', { name: /create sub-project/i });
    expect(submitButton).toBeDisabled();
  });

  it('closes modal when cancel is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <CreateSubProjectModal
        isOpen={true}
        onClose={onClose}
        onSubmit={vi.fn()}
        parentProjectName="Parent Project"
      />
    );

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(onClose).toHaveBeenCalled();
  });
});
