export function Button({ children, onClick, danger = false }: any) {
	return (
		<button className={`button ${danger ? "danger" : ""}`} onClick={onClick}>
			{children}
		</button>
	);
}
