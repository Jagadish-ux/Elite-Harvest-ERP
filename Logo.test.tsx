import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Logo from '../../components/Logo';

describe('Logo Component', () => {
  it('renders logo image', () => {
    render(<Logo />);
    const logoImage = screen.getByAltText('Elite Harvest Logo');
    expect(logoImage).toBeInTheDocument();
  });

  it('renders with text when showText is true', () => {
    render(<Logo showText={true} />);
    expect(screen.getByText('Elite Harvest')).toBeInTheDocument();
  });

  it('renders with tagline when showTagline is true', () => {
    render(<Logo showText={true} showTagline={true} />);
    expect(screen.getByText('ROOTED RIGHT. PICKED WITH PRIDE')).toBeInTheDocument();
  });

  it('applies correct size classes', () => {
    const { container } = render(<Logo size="xl" showText={true} />);
    expect(container.querySelector('.text-4xl')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(<Logo className="custom-class" />);
    expect(container.firstChild).toHaveClass('custom-class');
  });
});