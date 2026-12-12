import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import App from '../App';

describe('App', () => {
  it('renders Eventora branding and tagline', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getAllByText('Eventora').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Discover\. Experience\. Remember\./i).length).toBeGreaterThan(0);
  });
});
