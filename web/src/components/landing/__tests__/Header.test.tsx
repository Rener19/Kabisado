import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from '../Header';

vi.mock('@/components/ThemeToggle', () => ({
  ThemeToggle: () => <button type="button" aria-label="Toggle theme" />,
}));

describe('Header Component', () => {
  it('renders brand link, primary navigation, CTA, and toggles mobile menu', async () => {
    const user = userEvent.setup();
    render(<Header />);

    expect(screen.getByRole('link', { name: /kabisado/i })).toHaveAttribute('href', '/');

    const primaryNav = screen.getByRole('navigation', { name: /primary/i });
    expect(primaryNav).toHaveTextContent('Features');
    expect(primaryNav).toHaveTextContent('How It Works');
    expect(primaryNav).toHaveTextContent('Motion Lab');

    expect(screen.getByRole('link', { name: /open workspace/i })).toHaveAttribute(
      'href',
      '/chat'
    );

    const toggleButton = screen.getByRole('button', { name: /toggle mobile menu/i });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /open study workspace/i })
    ).toHaveAttribute('href', '/chat');
  });
});
