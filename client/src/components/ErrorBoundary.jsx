import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="center-screen" style={{ padding: '2rem' }}>
          <div className="card" style={{ maxWidth: 460, padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ marginTop: 0 }}>Something went wrong</h2>
            <p style={{ color: 'var(--text-subtle)', marginBottom: '1.25rem' }}>
              {this.state.message}
            </p>
            <button type="button" className="btn btn-primary" onClick={this.handleReset}>
              Reload application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
