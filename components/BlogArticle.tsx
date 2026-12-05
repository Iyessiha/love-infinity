import type { BlocArticle } from '@/lib/blog';

export function BlogBlocs({ blocs }: { blocs: BlocArticle[] }) {
  return (
    <>
      {blocs.map((b, i) => {
        if (b.type === 'p') return <p key={i}>{b.text}</p>;
        if (b.type === 'h2') return <h2 key={i} className="lp-doc-h2">{b.text}</h2>;
        if (b.type === 'ul') return <ul key={i}>{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>;
        if (b.type === 'faq') return (
          <div key={i} className="lp-faq" style={{ marginTop: 24 }}>
            {b.items.map((f, j) => <details key={j}><summary>{f.q}</summary><p>{f.r}</p></details>)}
          </div>
        );
        return null;
      })}
    </>
  );
}
