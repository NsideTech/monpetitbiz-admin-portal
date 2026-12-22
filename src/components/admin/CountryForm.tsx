'use client';

import React, { useMemo, useState } from 'react';
import { CountryFormValues, supportedValues, utcOffsetMinutes } from '@/lib/countries';

interface CountryFormProps {
  mode: 'create' | 'edit';
  initial: CountryFormValues;
  onSubmit: (values: CountryFormValues) => Promise<void>;
  onCancel: () => void;
  error?: string | null;
}

const TIMEZONE_WARNING =
  'Les notifications automatiques partiront avec un décalage tant que leur planification n\'est pas adaptée à ce fuseau.';

const field: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px', fontSize: '14px' };
const input: React.CSSProperties = { padding: '8px', border: '1px solid #ced4da', borderRadius: '4px', fontSize: '14px' };

/** Keeps the current value selectable even if the runtime's list omits it (e.g. an IANA alias). */
const withCurrent = (options: string[], current: string) =>
  current && !options.includes(current) ? [current, ...options] : options;

export function CountryForm({ mode, initial, onSubmit, onCancel, error }: CountryFormProps) {
  const [values, setValues] = useState<CountryFormValues>(initial);
  const [submitting, setSubmitting] = useState(false);
  const currencies = useMemo(() => withCurrent(supportedValues('currency'), values.currency), [values.currency]);
  const timeZones = useMemo(() => withCurrent(supportedValues('timeZone'), values.timezone), [values.timezone]);

  const set = (key: keyof CountryFormValues) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({ ...values, code: values.code.toUpperCase() });
    } finally {
      setSubmitting(false);
    }
  };

  const showTimezoneWarning = values.timezone !== '' && utcOffsetMinutes(values.timezone) !== 0;

  return (
    <form onSubmit={handleSubmit} style={{ background: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #dee2e6' }}>
      <h2 style={{ marginTop: 0 }}>{mode === 'create' ? 'Configurer un pays' : `Modifier ${initial.name}`}</h2>

      {error && (
        <div role="alert" style={{ padding: '10px', marginBottom: '12px', background: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>
          {error}
        </div>
      )}

      <label style={field}>
        Code pays
        <input style={input} value={values.code} onChange={set('code')} disabled={mode === 'edit'} maxLength={2} required />
      </label>
      <label style={field}>
        Nom
        <input style={input} value={values.name} onChange={set('name')} maxLength={100} required />
      </label>
      <label style={field}>
        Devise
        <select style={input} value={values.currency} onChange={set('currency')} required>
          {currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
        </select>
      </label>
      <label style={field}>
        Fuseau horaire
        <select style={input} value={values.timezone} onChange={set('timezone')} required>
          {timeZones.map((timeZone) => <option key={timeZone} value={timeZone}>{timeZone}</option>)}
        </select>
      </label>
      {showTimezoneWarning && (
        <p style={{ margin: '-4px 0 12px', fontSize: '13px', color: '#856404', background: '#fff3cd', padding: '8px', borderRadius: '4px' }}>
          {TIMEZONE_WARNING}
        </p>
      )}
      <label style={field}>
        Locale
        <input style={input} value={values.locale} onChange={set('locale')} placeholder="fr-CI" pattern="[a-z]{2}-[A-Z]{2}" required />
      </label>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button type="submit" disabled={submitting} style={{ padding: '8px 16px', background: '#2c5aa0', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Enregistrer
        </button>
        <button type="button" onClick={onCancel} style={{ padding: '8px 16px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Annuler
        </button>
      </div>
    </form>
  );
}
