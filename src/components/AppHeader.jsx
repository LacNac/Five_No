import { ArrowLeft, ChevronRight } from 'lucide-react';

export default function AppHeader({
  items = [],
  currentLabel,
  backAction = null,
  dataBadgeLabel,
}) {
  return (
    <header className="main-topbar">
      <div className="topbar-left">
        {backAction && (
          <a
            href={backAction.href}
            className="breadcrumb-back-link"
            onClick={(event) => {
              event.preventDefault();
              backAction.onClick();
            }}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{backAction.label}</span>
          </a>
        )}

        <nav aria-label="Breadcrumb" className="breadcrumbs">
          <ol className="breadcrumb-list">
            {items.map((item, index) => {
              const isCollapsibleRoot = items.length >= 2 && index === 0;
              return (
                <li
                  key={item.label}
                  className={`breadcrumb-item${isCollapsibleRoot ? ' is-collapsible' : ''}`}
                >
                  <a
                    href={item.href}
                    className="breadcrumb-link"
                    title={item.label}
                    onClick={(event) => {
                      event.preventDefault();
                      item.onClick();
                    }}
                  >
                    <span className="breadcrumb-link-full">{item.label}</span>
                    {isCollapsibleRoot && (
                      <span className="breadcrumb-link-ellipsis" aria-hidden="true">
                        …
                      </span>
                    )}
                  </a>
                  <ChevronRight
                    size={14}
                    className="breadcrumb-sep"
                    aria-hidden="true"
                  />
                </li>
              );
            })}

            <li className="breadcrumb-item is-current">
              <span
                className="breadcrumb-current"
                aria-current="page"
                title={currentLabel}
              >
                {currentLabel}
              </span>
            </li>
          </ol>
        </nav>
      </div>

      <span className="local-data-tag">
        <span aria-hidden="true" />
        {dataBadgeLabel}
      </span>
    </header>
  );
}
