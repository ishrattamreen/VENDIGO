import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Hook for an error tracker (Sentry etc.).
    console.error("Unhandled UI error", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="auth-loading" role="alert">
        <div className="auth-brand-icon">V</div>
        <p>Something went wrong.</p>
        <button className="primary-button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}
