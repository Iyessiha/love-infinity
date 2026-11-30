'use client';
import { useMemo, useState } from 'react';
import { villesPays } from '@/lib/villes';

/** Ville : saisie libre + suggestions cliquables (grandes villes du pays choisi), pour éviter les fautes de frappe. */
export function ChampVille({
  id, pays, value, onChange, className = 'in', placeholder, maxLength = 60,
}: {
  id: string; pays: string; value: string; onChange: (v: string) => void; className?: string; placeholder?: string; maxLength?: number;
}) {
  const [ouvert, setOuvert] = useState(false);
  const toutes = useMemo(() => villesPays(pays), [pays]);
  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    const liste = q ? toutes.filter((v) => v.toLowerCase().includes(q)) : toutes;
    return liste.slice(0, 8);
  }, [toutes, value]);
  const afficher = ouvert && suggestions.length > 0;

  return (
    <div className="sugg-pos">
      <input
        id={id}
        className={className}
        value={value}
        onChange={(e) => { onChange(e.target.value); setOuvert(true); }}
        onFocus={() => setOuvert(true)}
        onBlur={() => setTimeout(() => setOuvert(false), 120)}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        role="combobox"
        aria-expanded={afficher}
        aria-autocomplete="list"
        aria-controls={`${id}-liste`}
      />
      {afficher && (
        <ul className="sugg-liste" id={`${id}-liste`} role="listbox">
          {suggestions.map((v) => (
            <li key={v} role="option" aria-selected={v === value}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(v); setOuvert(false); }}>{v}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
