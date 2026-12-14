import type { IncomingMessage, ServerResponse } from "node:http";
export function atenderApi(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void>;
