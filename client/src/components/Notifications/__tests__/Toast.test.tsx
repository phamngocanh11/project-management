import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toast } from '../Toast';

describe('Toast Component', () => {
  it('renders toast with title and message', () => {
    const onClose = vi.fn();
    render(
      <Toast
        id="test-1"
        type="success"
        title="Success"
        message="Operation completed"
        onClose={onClose}
      />
    );

    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByText('Operation completed')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    
    render(
      <Toast
        id="test-1"
        type="info"
        title="Info"
        onClose={onClose}
      />
    );

    const closeButton = screen.getByRole('button');
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalledWith('test-1');
  });

  it('auto-dismisses after duration', async () => {
    const onClose = vi.fn();
    
    render(
      <Toast
        id="test-1"
        type="success"
        title="Success"
        duration={100}
        onClose={onClose}
      />
    );

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith('test-1');
    }, { timeout: 200 });
  });

  it('renders different types with correct styling', () => {
    const types: Array<'success' | 'error' | 'warning' | 'info'> = [
      'success',
      'error',
      'warning',
      'info',
    ];

    types.forEach((type) => {
      const { container } = render(
        <Toast
          id={`test-${type}`}
          type={type}
          title={type}
          onClose={vi.fn()}
        />
      );

      const toast = container.firstChild as HTMLElement;
      expect(toast).toHaveClass(`border-${type}/50`);
    });
  });
});
