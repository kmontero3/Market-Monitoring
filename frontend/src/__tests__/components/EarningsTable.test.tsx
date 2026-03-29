import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { EarningsTable } from '../../components/stock/EarningsTable';

describe('EarningsTable', () => {
  it('shows loading skeleton', () => {
    render(<EarningsTable isLoading={true} isError={false} data={undefined} />);
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('shows error state', () => {
    render(<EarningsTable isLoading={false} isError={true} data={undefined} />);
    expect(screen.getByText(/failed/i)).toBeInTheDocument();
  });

  it('renders earnings rows', () => {
    const data = [
      { period: '2025-12-31', actual: 2.1, estimate: 2.0, surprise: 0.1, surprise_percent: 5.0 },
      { period: '2025-09-30', actual: 1.9, estimate: 1.85, surprise: 0.05, surprise_percent: 2.7 },
    ];
    render(<EarningsTable isLoading={false} isError={false} data={data} />);
    expect(screen.getByText('2025-12-31')).toBeInTheDocument();
    expect(screen.getByText('2025-09-30')).toBeInTheDocument();
    expect(screen.getByText('+5.0%')).toBeInTheDocument();
  });
});
