import { useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/client.js';

type Props = {
  title: string;
  description: string;
  path: string;
  dataKey: string;
  emptyText: string;
  renderItem: (item: Record<string, unknown>, index: number) => ReactNode;
};

export function CapabilityCard({
  title,
  description,
  path,
  dataKey,
  emptyText,
  renderItem,
}: Props) {
  const [items, setItems] = useState<Record<string, unknown>[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getJson<Record<string, unknown>>(path)
      .then((data) => {
        if (!active) return;
        const responseItems = data[dataKey];
        setItems(Array.isArray(responseItems) ? responseItems as Record<string, unknown>[] : []);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to load data');
      });

    return () => {
      active = false;
    };
  }, [path, dataKey]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>

        {items === null && error === null && (
          <p role="status">Loading {title.toLowerCase()}...</p>
        )}
        {error !== null && (
          <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>
        )}
        {items !== null && items.length === 0 && (
          <p>{emptyText}</p>
        )}
        {items !== null && items.length > 0 && (
          <ul className="list-unstyled mb-0">
            {items.map((item, index) => (
              <li className="mb-2" key={index}>{renderItem(item, index)}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
