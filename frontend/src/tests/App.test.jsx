import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../App';

describe('App', () => {
  it('renders Eventora branding and tagline', () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    expect(screen.getByText('Eventora')).toBeInTheDocument();
    expect(
      screen.getByText('Discover. Experience. Remember.')
    ).toBeInTheDocument();
  });
});
