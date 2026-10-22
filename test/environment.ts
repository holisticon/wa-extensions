const PORT = Number.parseInt(process.env["PORT"] ?? "") || 7007;

export type Environment = typeof environment;
export const environment = {
  port: PORT,
  baseUrl: `http://localhost:${PORT}`,
};
