import { Component, type ReactNode } from "react";

type State = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = {
    hasError: false
  };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="fatalState">
          <h2>Dashboard error</h2>
          <p>Інтерфейс впав у render-циклі. Оновіть сторінку або перевірте telemetry payload.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
