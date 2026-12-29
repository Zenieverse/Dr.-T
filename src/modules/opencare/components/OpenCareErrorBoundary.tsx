import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface OpenCareErrorBoundaryProps {
  children: React.ReactNode;
  onReturnHome?: () => void;
}

interface OpenCareErrorBoundaryState {
  hasError: boolean;
  errorName: string | null;
  errorMessage: string | null;
}

export class OpenCareErrorBoundary extends React.Component<
  OpenCareErrorBoundaryProps,
  OpenCareErrorBoundaryState
> {
  constructor(props: OpenCareErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorName: null,
      errorMessage: null,
    };
  }

  static getDerivedStateFromError(error: Error): OpenCareErrorBoundaryState {
    return {
      hasError: true,
      errorName: error?.name || 'Error',
      errorMessage: error?.message || 'An unexpected error occurred while rendering OpenCare Network.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Log strictly non-sensitive diagnostic fields (never keys, tokens, or user inputs)
    console.error('[OpenCareErrorBoundary] Module render error captured', {
      module: 'OpenCarePage',
      errorName: error?.name || 'Error',
      errorMessage: error?.message || 'Unknown error',
      hasComponentStack: Boolean(info?.componentStack),
      timestamp: new Date().toISOString(),
    });
  }

  handleRetry = (): void => {
    this.setState({
      hasError: false,
      errorName: null,
      errorMessage: null,
    });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 font-sans">
        <section
          role="alert"
          aria-live="assertive"
          className="rounded-2xl border border-amber-300 bg-white p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-xl bg-amber-100 p-2.5 text-amber-800 border border-amber-200">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg sm:text-xl font-bold font-sans text-slate-900">
                OpenCare Network encountered a display error
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dr. T caught the issue so the rest of the platform stays available. No API keys or
                patient data were logged.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 font-mono break-words">
            <span className="font-bold text-slate-900">{this.state.errorName || 'Error'}:</span>{' '}
            {this.state.errorMessage || 'Unable to display OpenCare Network.'}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry OpenCare</span>
            </button>

            {this.props.onReturnHome && (
              <button
                type="button"
                onClick={this.props.onReturnHome}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                <Home className="h-3.5 w-3.5 text-slate-600" />
                <span>Return to Dr. T Home</span>
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }
}
