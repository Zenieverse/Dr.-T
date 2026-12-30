import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface CivilizationErrorBoundaryProps {
  children: React.ReactNode;
  onReturnHome?: () => void;
}

interface CivilizationErrorBoundaryState {
  hasError: boolean;
  errorName: string | null;
  errorMessage: string | null;
}

export class CivilizationErrorBoundary extends React.Component<
  CivilizationErrorBoundaryProps,
  CivilizationErrorBoundaryState
> {
  constructor(props: CivilizationErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorName: null,
      errorMessage: null,
    };
  }

  static getDerivedStateFromError(error: Error): CivilizationErrorBoundaryState {
    return {
      hasError: true,
      errorName: error?.name || 'Error',
      errorMessage: error?.message || 'An unexpected error occurred while rendering Civilization Academy.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[CivilizationErrorBoundary] Module render error captured', {
      module: 'CivilizationAcademyModule',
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
          className="rounded-2xl border border-[#C9A24B]/50 bg-[#F7F2E7] p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-xl bg-[#0B1526] p-2.5 text-[#C9A24B]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg sm:text-xl font-bold text-[#0B1526]">
                Civilization Academy encountered a display error
              </h1>
              <p className="text-sm text-[#334155] leading-relaxed">
                Dr. T isolated the issue so the rest of the platform stays available. No API keys or
                personal data were logged.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#0B1526]/15 bg-white px-4 py-3 text-xs text-[#334155] font-mono break-words">
            <span className="font-bold text-[#0B1526]">{this.state.errorName || 'Error'}:</span>{' '}
            {this.state.errorMessage || 'Unable to display Civilization Academy.'}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1526] hover:bg-[#14233C] px-4 py-2.5 text-xs font-semibold text-[#F7F2E7] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#C9A24B] focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#C9A24B]" />
              <span>Retry Academy</span>
            </button>

            {this.props.onReturnHome && (
              <button
                type="button"
                onClick={this.props.onReturnHome}
                className="inline-flex items-center gap-2 rounded-xl border border-[#0B1526]/20 bg-white hover:bg-[#F7F2E7] px-4 py-2.5 text-xs font-semibold text-[#0B1526] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#C9A24B] focus-visible:ring-offset-2"
              >
                <Home className="h-3.5 w-3.5 text-[#0B1526]" />
                <span>Return to Dr. T Home</span>
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }
}
