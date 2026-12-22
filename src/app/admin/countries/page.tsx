'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CountryForm } from '@/components/admin/CountryForm';
import { CountryTable } from '@/components/admin/CountryTable';
import {
  CountryAdminView,
  CountryFormValues,
  CountryStatus,
  createCountry,
  fetchCountries,
  updateCountry,
} from '@/lib/countries';

type FormState = { mode: 'create' | 'edit'; initial: CountryFormValues } | null;

const EMPTY_FORM: CountryFormValues = { code: '', name: '', currency: 'XOF', timezone: 'Africa/Abidjan', locale: '' };

const toFormValues = (country: CountryAdminView): CountryFormValues => ({
  code: country.code,
  name: country.name,
  currency: country.currency ?? EMPTY_FORM.currency,
  timezone: country.timezone ?? EMPTY_FORM.timezone,
  locale: country.locale ?? `fr-${country.code}`,
});

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Erreur inattendue');

export default function CountriesPage() {
  const [countries, setCountries] = useState<CountryAdminView[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setPageError(null);
      setCountries(await fetchCountries());
    } catch (error) {
      setPageError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (code: string, status: CountryStatus) => {
    try {
      setPageError(null);
      await updateCountry(code, { status });
      await load();
    } catch (error) {
      setPageError(errorMessage(error));
    }
  };

  const openForm = (mode: 'create' | 'edit', initial: CountryFormValues) => {
    setFormError(null);
    setForm({ mode, initial });
  };

  const handleSubmit = async (values: CountryFormValues) => {
    try {
      if (form?.mode === 'edit') {
        const { code, ...changes } = values;
        await updateCountry(code, changes);
      } else {
        await createCountry(values);
      }
      setForm(null);
      await load();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, marginBottom: '8px' }}>Pays</h1>
          <p style={{ margin: 0, color: '#6c757d', fontSize: '14px' }}>
            Ouvrez, mettez en pause ou configurez les pays où Bambu accepte de nouvelles inscriptions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm('create', EMPTY_FORM)}
          style={{ padding: '10px 16px', background: '#2c5aa0', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          Ajouter un pays
        </button>
      </div>

      {pageError && (
        <div role="alert" style={{ padding: '12px', marginBottom: '16px', background: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>
          {pageError}
        </div>
      )}

      {form && (
        <CountryForm
          key={`${form.mode}-${form.initial.code}`}
          mode={form.mode}
          initial={form.initial}
          error={formError}
          onSubmit={handleSubmit}
          onCancel={() => setForm(null)}
        />
      )}

      {loading ? (
        <p>Chargement…</p>
      ) : (
        <CountryTable
          countries={countries}
          onStatusChange={handleStatusChange}
          onEdit={(country) => openForm('edit', toFormValues(country))}
          onConfigure={(country) => openForm('create', toFormValues(country))}
        />
      )}
    </div>
  );
}
