import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LoadingSkeleton from '../../components/LoadingSkeleton';

describe('LoadingSkeleton Component', () => {
  it('renders card skeleton by default', () => {
    const { container } = render(<LoadingSkeleton />);
    
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(container.querySelectorAll('.skeleton')).toHaveLength(5); // Default card skeleton elements
  });

  it('renders specified number of card skeletons', () => {
    const { container } = render(<LoadingSkeleton type="card" count={5} />);
    
    const cards = container.querySelectorAll('.animate-pulse');
    expect(cards).toHaveLength(5);
  });

  it('renders table skeleton correctly', () => {
    const { container } = render(<LoadingSkeleton type="table" />);
    
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    // Should have header skeleton and multiple row skeletons
    expect(container.querySelectorAll('.skeleton')).toHaveLength(11); // 1 header + 5 rows * 2 elements each
  });

  it('renders chart skeleton correctly', () => {
    const { container } = render(<LoadingSkeleton type="chart" />);
    
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(container.querySelector('.h-80')).toBeInTheDocument(); // Chart height
  });

  it('renders list skeleton correctly', () => {
    const { container } = render(<LoadingSkeleton type="list" count={4} />);
    
    const listItems = container.querySelectorAll('.animate-pulse');
    expect(listItems).toHaveLength(4);
  });

  it('applies custom className', () => {
    const { container } = render(<LoadingSkeleton className="custom-skeleton" />);
    
    expect(container.firstChild).toHaveClass('custom-skeleton');
  });

  it('has proper accessibility attributes', () => {
    render(<LoadingSkeleton />);
    
    const skeleton = screen.getByRole('status');
    expect(skeleton).toHaveAttribute('aria-label', 'Loading content');
  });

  it('renders with fade-in animation class', () => {
    const { container } = render(<LoadingSkeleton />);
    
    expect(container.firstChild).toHaveClass('fade-in');
  });
});