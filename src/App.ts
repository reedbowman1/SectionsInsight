import Server from "./rest/Server";

(async (): Promise<void> => {
	const port = 4321;
	const server = new Server(port);

	try {
		await server.start();
	} catch (_err) {}
})();
