import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import Devices from '../pages/Devices';
import { AuthContext } from '../AuthContext';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    get: jest.fn((url: string) => {
      if (url === '/users') {
        return Promise.resolve({ data: [] });
      }

      if (url === '/devices') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              name: 'HP LaserJet',
              type: 'Printer',
              inventoryNo: 'INV-001',
              location: '101',
              status: 'IN_STOCK',
              responsibleUser: null,
              _count: { documents: 0, acts: 0, events: 0 },
            },
          ],
        });
      }

      return Promise.resolve({ data: [] });
    }),
    delete: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
  },
}));

describe('Devices list', () => {
  test('renders device management screen and device item correctly', async () => {
    render(
      <AuthContext.Provider
        value={{ token: 'fake-token', setToken: jest.fn(), role: 'ADMIN', user: null }}
      >
        <Devices />
      </AuthContext.Provider>
    );

    expect(screen.getByRole('heading', { name: /техніка|devices/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('HP LaserJet')).toBeInTheDocument();
      expect(screen.getByText(/INV-001/i)).toBeInTheDocument();
    });
  });
});
