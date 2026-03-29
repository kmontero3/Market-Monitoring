import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { server } from '../mocks/server';
import { MarketSummaryBar } from '../../components/dashboard/MarketSummaryBar';

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('MarketSummaryBar', () => {
  it('renders loading skeleton initially', () => {
    renderWithQuery(<MarketSummaryBar />);
    // While loading, the bar should be a skeleton div (animate-pulse)
    const bar = document.querySelector('.animate-pulse');
    expect(bar).toBeInTheDocument();
  });

  it('renders INDICES group label after data loads', async () => {
    renderWithQuery(<MarketSummaryBar />);
    const label = await screen.findByText('INDICES', {}, { timeout: 3000 });
    expect(label).toBeInTheDocument();
  });

  it('renders an index name from the data', async () => {
    renderWithQuery(<MarketSummaryBar />);
    const item = await screen.findByText('S&P 500', {}, { timeout: 3000 });
    expect(item).toBeInTheDocument();
  });
});
