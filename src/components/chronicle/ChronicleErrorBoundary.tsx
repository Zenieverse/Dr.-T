import React from 'react';

interface ChronicleErrorBoundaryState {
  hasError: boolean;
}

export class ChronicleErrorBoundary extends React.Component<
  { children: React.ReactNode; onReturnHome?: () => void },
  ChronicleErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onReturnHome?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ChronicleErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[ChronicleErrorBoundary]', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[70dvh] bg-[#07090F] text-[#F4EFE6] flex items-center justify-center p-8">
          <div className="max-w-md border border-[#D4AF6A]/25 bg-[#0E131D] p-8 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A]">
              Archive Notice
            </div>
            <h2 className="text-2xl font-serif">The Chronicle could not render this view.</h2>
            <p className="text-sm text-[#F4EFE6]/70 leading-relaxed">
              Your saved reflections remain untouched in browser storage. Reload or return to the
              main platform.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="min-h-[44px] px-4 py-2 bg-[#D4AF6A] text-[#07090F] text-sm font-semibold"
              >
                Retry view
              </button>
              {this.props.onReturnHome && (
                <button
                  type="button"
                  onClick={this.props.onReturnHome}
                  className="min-h-[44px] px-4 py-2 border border-white/20 text-sm text-[#F4EFE6]"
                >
                  Return home
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
