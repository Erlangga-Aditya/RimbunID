import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  resetKey: number;
}

/**
 * Pagar kesalahan terakhir: crash tak terduga tidak lagi membekukan UI,
 * pengguna mendapat pilihan mencoba lagi.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, resetKey: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("ErrorBoundary menangkap render error:", error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState((prev) => ({ hasError: false, resetKey: prev.resetKey + 1 }));
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="page">
          <div className="card" role="alert">
            <h2 className="section__title">Terjadi kesalahan tak terduga</h2>
            <p className="muted">
              Aplikasi akan mencoba memulihkan diri. Anda juga bisa menutup halaman dan membuka lagi.
            </p>
            <button type="button" className="btn btn--primary" onClick={this.handleRetry}>
              Coba Lagi
            </button>
          </div>
        </div>
      );
    }
    return <div key={this.state.resetKey}>{this.props.children}</div>;
  }
}
