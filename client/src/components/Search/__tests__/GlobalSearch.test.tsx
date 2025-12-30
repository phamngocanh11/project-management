import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { GlobalSearch } from '../GlobalSearch';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('GlobalSearch Component', () => {
  const renderWithRouter = (component: React.ReactElement) => {
    return render(<BrowserRouter>{component}</BrowserRouter>);
  };

  it('does not render when closed', () => {
    const { container } = renderWithRouter(
      <GlobalSearch isOpen={false} onClose={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders when open', () => {
    renderWithRouter(<GlobalSearch isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByPlaceholderText(/search tasks, projects/i)).toBeInTheDocument();
  });

  it('shows search results when typing', async () => {
    const user = userEvent.setup();
    renderWithRouter(<GlobalSearch isOpen={true} onClose={vi.fn()} />);

    const input = screen.getByPlaceholderText(/search tasks, projects/i);
    await user.type(input, 'design');

    // Should show some results (mock data)
    expect(screen.getByText(/design system documentation/i)).toBeInTheDocument();
  });

  it('closes when ESC is pressed', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    
    renderWithRouter(<GlobalSearch isOpen={true} onClose={onClose} />);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('clears search query when X button is clicked', async () => {
    const user = userEvent.setup();
    renderWithRouter(<GlobalSearch isOpen={true} onClose={vi.fn()} />);

    const input = screen.getByPlaceholderText(/search tasks, projects/i) as HTMLInputElement;
    await user.type(input, 'test');
    expect(input.value).toBe('test');

    const clearButton = screen.getByRole('button', { name: '' });
    await user.click(clearButton);
    expect(input.value).toBe('');
  });
});
