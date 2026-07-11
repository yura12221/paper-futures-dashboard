import type { PageId } from "../../types/telemetry";

const items: Array<{ id: PageId; label: string; short: string }> = [
  { id: "overview", label: "Огляд", short: "Огляд" },
  { id: "market", label: "Ринок", short: "Ринок" },
  { id: "positions", label: "Відкриті позиції", short: "Позиції" },
  { id: "candidates", label: "Кандидати", short: "Сигнали" },
  { id: "trades", label: "Угоди", short: "Угоди" },
  { id: "early-abort", label: "Early abort", short: "Abort" },
  { id: "rejected", label: "Відхилені сигнали", short: "Відмови" },
  { id: "analytics", label: "Аналітика", short: "Аналітика" },
  { id: "system", label: "Стан системи", short: "Система" }
];

export function Sidebar({
  currentPage,
  onSelectPage
}: {
  currentPage: PageId;
  onSelectPage: (page: PageId) => void;
}) {
  return (
    <>
      <aside className="sidebar">
        <div className="brandBlock">
          <span className="eyebrow">Paper Trading</span>
          <h1>Trading Terminal</h1>
          <p>Локальний bot + telemetry API + публічний dashboard без live-ордерів.</p>
        </div>
        <nav className="sidebarNav" aria-label="Основна навігація">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === currentPage ? "active" : ""}
              onClick={() => onSelectPage(item.id)}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <nav className="bottomNav" aria-label="Мобільна навігація">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === currentPage ? "active" : ""}
            onClick={() => onSelectPage(item.id)}
          >
            {item.short}
          </button>
        ))}
      </nav>
    </>
  );
}
