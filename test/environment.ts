const port = Number.parseInt(process.env["PORT"] ?? "") || 7007;

export type Environment = typeof environment;
export const environment = {
  port,
  baseUrl: `http://localhost:${port}`,
};
