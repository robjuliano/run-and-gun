import type { Server } from 'node:http';
export function serve(root: string, port?: number, quiet?: boolean): Promise<Server>;
