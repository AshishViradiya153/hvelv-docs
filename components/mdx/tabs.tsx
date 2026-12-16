'use client';

import {
  Children,
  isValidElement,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

type TabProps = {
  title?: string;
  label?: string;
  children: ReactNode;
};

export function Tabs({ children, label }: { children: ReactNode; label?: string }) {
  const items = Children.toArray(children)
    .filter(isValidElement)
    .filter((child) => {
      const title = (child.props as TabProps).title ?? (child.props as TabProps).label;
      return typeof title === 'string' && title.length > 0;
    }) as React.ReactElement<TabProps>[];
  const [active, setActive] = useState(0);
  const id = useId();
  const triggers = useRef<Array<HTMLButtonElement | null>>([]);

  if (items.length === 0) return null;

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    let next: number | undefined;

    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;

    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    triggers.current[next]?.focus();
  }

  return (
    <div className="docs-tabs">
      <div className="docs-tabs__list" role="tablist" aria-label={label} aria-orientation="horizontal">
        {items.map((item, index) => {
          const selected = index === active;
          const labelText = item.props.title ?? item.props.label ?? `Tab ${index + 1}`;
          return (
            <button
              key={`${id}-tab-${index}`}
              ref={(node) => {
                triggers.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${index}`}
              tabIndex={selected ? 0 : -1}
              className={`docs-tabs__trigger${selected ? ' is-active' : ''}`}
              onClick={() => setActive(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {labelText}
            </button>
          );
        })}
      </div>
      {items.map((item, index) => (
        <div
          key={`${id}-panel-${index}`}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0}
          hidden={index !== active}
          className="docs-tabs__panel"
        >
          {item.props.children}
        </div>
      ))}
    </div>
  );
}

export function Tab({ children }: TabProps) {
  return <>{children}</>;
}
