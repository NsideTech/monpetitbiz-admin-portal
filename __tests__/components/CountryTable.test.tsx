import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { CountryTable } from '@/components/admin/CountryTable';
import type { CountryAdminView } from '@/lib/countries';

const view = (overrides: Partial<CountryAdminView>): CountryAdminView => ({
  code: 'CI',
  name: "Côte d'Ivoire",
  status: 'live',
  currency: 'XOF',
  timezone: 'Africa/Abidjan',
  locale: 'fr-CI',
  configured: true,
  waitlistCount: 0,
  launchedAt: '2026-12-22T00:00:00.000Z',
  updatedBy: 'fabrice',
  updatedAt: '2026-12-22T00:00:00.000Z',
  ...overrides,
});

const renderTable = (countries: CountryAdminView[], confirm: (message: string) => boolean = () => true) => {
  const handlers = { onStatusChange: jest.fn(), onEdit: jest.fn(), onConfigure: jest.fn() };
  render(<CountryTable countries={countries} confirm={confirm} {...handlers} />);
  return handlers;
};

describe('CountryTable', () => {
  it('offers "Ouvrir" for a configured waitlist country', () => {
    renderTable([view({ code: 'SN', name: 'Sénégal', status: 'waitlist', launchedAt: null })]);

    expect(screen.getByRole('button', { name: 'Ouvrir' })).toBeInTheDocument();
  });

  it('offers "Mettre en pause" for a live country, with the reassurance about existing merchants', () => {
    renderTable([view({})]);

    expect(screen.getByRole('button', { name: 'Mettre en pause' })).toBeInTheDocument();
    expect(
      screen.getByText('Les commerçants déjà inscrits gardent leur accès. Seules les nouvelles inscriptions sont bloquées.'),
    ).toBeInTheDocument();
  });

  it('offers "Rouvrir" for a paused country', () => {
    renderTable([view({ status: 'paused' })]);

    expect(screen.getByRole('button', { name: 'Rouvrir' })).toBeInTheDocument();
  });

  it('offers "Configurer" and shows the waitlist count for an unconfigured country', () => {
    const handlers = renderTable([
      view({ code: 'BF', name: 'Burkina Faso', status: 'waitlist', configured: false, waitlistCount: 37, currency: null, timezone: null, locale: null, launchedAt: null }),
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Configurer' }));

    expect(screen.getByText('37')).toBeInTheDocument();
    expect(handlers.onConfigure).toHaveBeenCalledWith(expect.objectContaining({ code: 'BF' }));
    expect(screen.queryByRole('button', { name: 'Ouvrir' })).not.toBeInTheDocument();
  });

  it('does not change the status when the confirmation is declined', () => {
    const confirm = jest.fn(() => false);
    const handlers = renderTable([view({ code: 'SN', name: 'Sénégal', status: 'waitlist', launchedAt: null })], confirm);

    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Sénégal'));
    expect(handlers.onStatusChange).not.toHaveBeenCalled();
  });

  it('opens the country once confirmed', () => {
    const handlers = renderTable([view({ code: 'SN', name: 'Sénégal', status: 'waitlist', launchedAt: null })]);

    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));

    expect(handlers.onStatusChange).toHaveBeenCalledWith('SN', 'live');
  });

  it('pauses a live country once confirmed', () => {
    const handlers = renderTable([view({})]);

    fireEvent.click(screen.getByRole('button', { name: 'Mettre en pause' }));

    expect(handlers.onStatusChange).toHaveBeenCalledWith('CI', 'paused');
  });
});
