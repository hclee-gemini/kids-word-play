import { Component, type ReactNode } from 'react';

export class StartupBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="startup-screen" role="alert">
        <h1>Word Play</h1>
        <p>화면을 열지 못했어요.</p>
        <a href="./">다시 열기</a>
      </main>
    );
  }
}
