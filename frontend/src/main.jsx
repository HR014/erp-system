import { Component, lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

const App = lazy(() => import('./App'));

class AppBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main role="alert" style={{ padding: 24 }}>
        <h2>ERP could not display this page</h2>
        <p>{String(this.state.error.message || this.state.error)}</p>
        <button type="button" onClick={() => window.location.reload()}>Reload ERP</button>
      </main>
    );
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppBoundary>
      <Suspense fallback={<p role="status">Loading ERP...</p>}>
        <App />
      </Suspense>
    </AppBoundary>
  </StrictMode>
);
