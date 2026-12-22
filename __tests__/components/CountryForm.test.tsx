import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CountryForm } from '@/components/admin/CountryForm';
import { utcOffsetMinutes } from '@/lib/countries';

const TIMEZONE_WARNING =
  'Les notifications automatiques partiront avec un décalage tant que leur planification n\'est pas adaptée à ce fuseau.';

describe('utcOffsetMinutes', () => {
  it('is 0 for Abidjan and 60 for Niamey', () => {
    const at = new Date('2026-12-22T12:00:00Z');
    expect(utcOffsetMinutes('Africa/Abidjan', at)).toBe(0);
    expect(utcOffsetMinutes('Africa/Niamey', at)).toBe(60);
  });
});

describe('CountryForm', () => {
  const initial = { code: 'NE', name: 'Niger', currency: 'XOF', timezone: 'Africa/Abidjan', locale: 'fr-NE' };

  it('warns when the chosen time zone is not UTC+0', () => {
    render(<CountryForm mode="create" initial={initial} onSubmit={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.queryByText(TIMEZONE_WARNING)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Fuseau horaire'), { target: { value: 'Africa/Niamey' } });

    expect(screen.getByText(TIMEZONE_WARNING)).toBeInTheDocument();
  });

  it('submits the typed values', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<CountryForm mode="create" initial={initial} onSubmit={onSubmit} onCancel={jest.fn()} />);

    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'République du Niger' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ ...initial, name: 'République du Niger' }));
  });

  it('locks the country code when editing', () => {
    render(<CountryForm mode="edit" initial={initial} onSubmit={jest.fn()} onCancel={jest.fn()} />);

    expect(screen.getByLabelText('Code pays')).toBeDisabled();
  });

  it('shows the error passed by the page', () => {
    render(
      <CountryForm mode="edit" initial={initial} onSubmit={jest.fn()} onCancel={jest.fn()} error="Le bot ne parle pas encore cette langue : impossible d'ouvrir ce pays." />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent("Le bot ne parle pas encore cette langue");
  });
});
