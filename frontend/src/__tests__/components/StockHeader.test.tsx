import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StockHeader } from '../../components/stock/StockHeader';
import { MemoryRouter } from 'react-router-dom';

function renderHeader(props: Parameters<typeof StockHeader>[0]) {
  return render(
    <MemoryRouter>
      <StockHeader {...props} />
    </MemoryRouter>
  );
}

describe('StockHeader', () => {
  it('shows loading skeleton when isLoading is true', () => {
    renderHeader({ isLoading: true, isError: false, data: undefined });
    // CardSkeleton renders divs with animate-pulse
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('shows error message when isError is true', () => {
    renderHeader({ isLoading: false, isError: true, data: undefined });
    expect(screen.getByText(/failed to load stock data/i)).toBeInTheDocument();
  });

  it('renders ticker and price when data is provided', () => {
    renderHeader({
      isLoading: false,
      isError: false,
      data: {
        ticker: 'AAPL',
        name: 'Apple Inc.',
        price: 185.0,
        change_abs: 2.5,
        change_pct: 1.37,
        high_52w: 220.0,
        low_52w: 150.0,
        volume: 55_000_000,
        avg_volume_20d: 52_000_000,
      },
    });
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.getByText('Apple Inc.')).toBeInTheDocument();
    expect(screen.getByText(/185/)).toBeInTheDocument();
  });

  it('applies green styling for positive change', () => {
    renderHeader({
      isLoading: false,
      isError: false,
      data: {
        ticker: 'AAPL', name: 'Apple Inc.', price: 185.0,
        change_abs: 2.5, change_pct: 1.37,
        high_52w: 220.0, low_52w: 150.0,
        volume: 55_000_000, avg_volume_20d: 52_000_000,
      },
    });
    const badge = document.querySelector('.bg-green-900\\/40');
    expect(badge).toBeInTheDocument();
  });

  it('applies red styling for negative change', () => {
    renderHeader({
      isLoading: false,
      isError: false,
      data: {
        ticker: 'MSFT', name: 'Microsoft', price: 300.0,
        change_abs: -5.0, change_pct: -1.64,
        high_52w: 350.0, low_52w: 250.0,
        volume: 30_000_000, avg_volume_20d: 28_000_000,
      },
    });
    const badge = document.querySelector('.bg-red-900\\/40');
    expect(badge).toBeInTheDocument();
  });
});
