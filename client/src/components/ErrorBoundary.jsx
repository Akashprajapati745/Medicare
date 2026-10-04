import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="container" style={{ padding: "80px 20px", textAlign: "center" }}>
        <h2>Something went wrong</h2>
        <p className="muted">An unexpected error occurred. Please reload the page.</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
