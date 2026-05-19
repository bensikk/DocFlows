import React from 'react';
import { render, screen } from '@testing-library/react';
import Login from '../pages/Login';
import { AuthContext } from '../AuthContext';

describe('Login form', () => {
  test('renders email, password and login button', () => {
    const { container } = render(
      <AuthContext.Provider
        value={{ token: '', setToken: jest.fn(), role: '', user: null }}
      >
        <Login />
      </AuthContext.Provider>
    );

    expect(screen.getByDisplayValue('admin@court.local')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Admin123!')).toBeInTheDocument();
    expect(container.querySelector('input[type="password"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /увійти|sign in|login/i })).toBeInTheDocument();
  });
});
