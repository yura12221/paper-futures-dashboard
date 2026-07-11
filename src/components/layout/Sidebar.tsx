import type { PageId } from "../../types/telemetry";

const items: Array<{ id: PageId; label: string }> = [
  { id: "overview", label: "Огляд" },
  { id: "market", label: "Ринок" },
  { id: "positions", label: "Відкриті позиції" },
  { id: "candidates", label: "Кандидати" },
  { id: "trades", label: "Угоди" },
  { id: "early-abort", label: "Early abort" },
  { id: "rejected", label: "Відхилені сигнали" },
  { id: "analytics", label: "Аналітика" },
  { id: "system", label: "Стан системи" }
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
          <span className="eyebrow">PAPER TRADING</span>
          <h1>Термінал бота</h1>
          <p>Read-only інтерфейс для аналізу роботи paper-trading стратегії.</p>
        </div>
        <nav className="sidebarNav" aria-label="Основна навігація">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === currentPage ? "active" : ""}
              onClick={() => onSelectPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
      <nav className="bottomNav" aria-label="Мобільна навігація">
        {items.slice(0, 5).map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === currentPage ? "active" : ""}
            onClick={() => onSelectPage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </>
  );
}
