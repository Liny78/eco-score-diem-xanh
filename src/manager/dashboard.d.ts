export type DataApi = (method: string, url: string, body?: unknown) => Promise<any>;
export function mountDashboard(root: ShadowRoot, api: DataApi): () => void;
