import React, { type JSX } from "react";

type State = {
	hasError: boolean;
	error?: Error | null;
};

export default class ErrorBoundary extends React.Component<
	{
		children: React.ReactNode;
		fallback?: React.ReactNode;
	},
	State
> {
	constructor(props: any) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, error };
	}

	reset = () => this.setState({ hasError: false, error: null });

	render() {
		if (this.state.hasError) {
			return (
				<div style={{ padding: 12 }}>
					<h3>Something went wrong.</h3>
					<p style={{ color: "#a00" }}>{this.state.error?.message ?? "An unexpected error occurred."}</p>
					<div style={{ marginTop: 8 }}>
						<button onClick={this.reset}>Try again</button>
					</div>
				</div>
			);
		}

		return this.props.children as JSX.Element;
	}
}
