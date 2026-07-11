import type { ReactNode } from "react";

export function Drawer({
  open,
  title,
  onClose,
  children
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className={`drawer ${open ? "open" : ""}`} aria-hidden={!open}>
      <div className="drawerBackdrop" onClick={onClose} />
      <aside className="drawerPanel" role="dialog" aria-modal="true" aria-label={title}>
        <header className="drawerHeader">
          <h3>{title}</h3>
          <button type="button" className="ghostButton" onClick={onClose} aria-label="Закрити деталі">Закрити</button>
        </header>
        <div className="drawerBody">{children}</div>
      </aside>
    </div>
  );
}
