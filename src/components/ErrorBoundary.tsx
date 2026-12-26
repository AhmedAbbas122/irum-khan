import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'We encountered an unexpected issue loading this view. Please refresh the page to continue.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendlyMessage =
            'Unable to complete the request due to permissions or connectivity. Please refresh or sign in again.';
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="min-h-screen bg-[#F5EFE8] text-[#171513] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#171513]/15 p-8 space-y-5 text-center">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              Irum Khan Salon &amp; Academy
            </p>
            <h1 className="font-serif-editorial text-3xl text-[#171513]">
              Something Went Wrong
            </h1>
            <p className="text-sm text-[#171513]/75">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase hover:bg-[#9B322C] transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
