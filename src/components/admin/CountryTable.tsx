'use client';

import React from 'react';
import type { CountryAdminView, CountryStatus } from '@/lib/countries';

interface CountryTableProps {
  countries: CountryAdminView[];
  onStatusChange: (code: string, status: CountryStatus) => void;
  onEdit: (country: CountryAdminView) => void;
  onConfigure: (country: CountryAdminView) => void;
  /** Injected so tests do not depend on window.confirm. */
  confirm?: (message: string) => boolean;
}

const STATUS_BADGES: Record<CountryStatus, { label: string; background: string }> = {
  live: { label: 'Ouvert', background: '#28a745' },
  waitlist: { label: "Liste d'attente", background: '#6c757d' },
  paused: { label: 'En pause', background: '#ffc107' },
};

const PAUSE_NOTICE = 'Les commerçants déjà inscrits gardent leur accès. Seules les nouvelles inscriptions sont bloquées.';

const cell: React.CSSProperties = { padding: '12px', borderBottom: '1px solid #dee2e6', fontSize: '14px', verticalAlign: 'top' };
const button = (background: string): React.CSSProperties => ({
  padding: '6px 12px',
  marginRight: '6px',
  border: 'none',
  borderRadius: '4px',
  background,
  color: 'white',
  cursor: 'pointer',
  fontSize: '13px',
});

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString('fr-FR') : '—');

export function CountryTable({
  countries,
  onStatusChange,
  onEdit,
  onConfigure,
  confirm = (message) => window.confirm(message),
}: CountryTableProps) {
  const changeStatus = (country: CountryAdminView, status: CountryStatus, effect: string) => {
    if (confirm(`${country.name} : ${effect}\n\nConfirmer ?`)) {
      onStatusChange(country.code, status);
    }
  };

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white' }}>
      <thead>
        <tr style={{ background: '#f8f9fa', textAlign: 'left' }}>
          {['Pays', 'Statut', 'Devise', 'Fuseau', 'Locale', "Liste d'attente", 'Ouvert le', 'Modifié par', 'Actions'].map((title) => (
            <th key={title} style={{ ...cell, fontWeight: 'bold' }}>{title}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {countries.map((country) => {
          const badge = STATUS_BADGES[country.status];
          return (
            <tr key={country.code}>
              <td style={cell}>{country.name} <span style={{ color: '#6c757d' }}>({country.code})</span></td>
              <td style={cell}>
                <span style={{ padding: '4px 8px', borderRadius: '4px', background: badge.background, color: 'white', fontSize: '12px', fontWeight: 'bold' }}>
                  {country.configured ? badge.label : 'Non configuré'}
                </span>
              </td>
              <td style={cell}>{country.currency ?? '—'}</td>
              <td style={cell}>{country.timezone ?? '—'}</td>
              <td style={cell}>{country.locale ?? '—'}</td>
              <td style={cell}>{country.waitlistCount}</td>
              <td style={cell}>{formatDate(country.launchedAt)}</td>
              <td style={cell}>{country.updatedBy ?? '—'}</td>
              <td style={cell}>
                {!country.configured && (
                  <button type="button" style={button('#2c5aa0')} onClick={() => onConfigure(country)}>Configurer</button>
                )}
                {country.configured && country.status === 'waitlist' && (
                  <button type="button" style={button('#28a745')} onClick={() => changeStatus(country, 'live', 'ouvrir les inscriptions.')}>Ouvrir</button>
                )}
                {country.configured && country.status === 'paused' && (
                  <button type="button" style={button('#28a745')} onClick={() => changeStatus(country, 'live', 'rouvrir les inscriptions.')}>Rouvrir</button>
                )}
                {country.configured && country.status === 'live' && (
                  <>
                    <button type="button" style={button('#dc3545')} onClick={() => changeStatus(country, 'paused', `suspendre les nouvelles inscriptions. ${PAUSE_NOTICE}`)}>Mettre en pause</button>
                    <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6c757d' }}>{PAUSE_NOTICE}</p>
                  </>
                )}
                {country.configured && (
                  <button type="button" style={button('#6c757d')} onClick={() => onEdit(country)}>Modifier</button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
