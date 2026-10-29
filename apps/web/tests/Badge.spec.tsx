import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { Badge } from '../src/components/common/Badge';

describe('Badge Component', () => {
  it('renders children text correctly', () => {
    render(<Badge variant="approved">Verified Report</Badge>);
    expect(screen.getByText('Verified Report')).toBeInTheDocument();
  });

  it('applies approved variant styles', () => {
    const { container } = render(<Badge variant="approved">Approved</Badge>);
    expect(container.firstChild).toHaveClass('bg-emerald-100');
  });

  it('applies sparse sample variant styles', () => {
    const { container } = render(<Badge variant="sparse">Sparse Sample</Badge>);
    expect(container.firstChild).toHaveClass('bg-orange-50');
  });

  it('applies outdated variant styles', () => {
    const { container } = render(<Badge variant="outdated">Outdated (&gt;14d)</Badge>);
    expect(container.firstChild).toHaveClass('bg-amber-50');
  });
});
