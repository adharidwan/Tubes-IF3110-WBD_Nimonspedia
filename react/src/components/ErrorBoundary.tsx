import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log to monitoring in real use; console for now
    console.error("React error boundary caught an error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-center px-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Terjadi kesalahan</h1>
            <p className="text-gray-600">Silakan muat ulang halaman atau coba beberapa saat lagi.</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

