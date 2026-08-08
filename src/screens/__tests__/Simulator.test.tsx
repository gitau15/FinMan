import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Simulator } from '../Simulator';

// The store's initial state carries the default config, so the Simulator renders
// without touching IndexedDB — a good pure-UI smoke test of the engine wiring.
describe('<Simulator />', () => {
  it('renders and shows a verdict for the default scenario (avg 800, full plan)', () => {
    render(<Simulator />);
    expect(screen.getByRole('heading', { name: /simulator/i })).toBeInTheDocument();
    // Default sliders (avg 800, 21 weeks, full plan) → TIGHT.
    expect(screen.getByText(/tight/i)).toBeInTheDocument();
    // Reference need figure for the full plan.
    expect(screen.getAllByText(/u15,760/).length).toBeGreaterThan(0);
  });
});
