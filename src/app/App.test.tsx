import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '@/app/App';

describe('App foundation shell', () => {
  it('renders the SAATHI 30 heading and tagline', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /saathi 30/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/your emergency\. one action\. a network of help\./i)
    ).toBeInTheDocument();
  });
});
