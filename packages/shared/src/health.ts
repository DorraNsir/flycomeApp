export const HEALTH_PATH = '/health';

/** Contract of `GET /health`. */
export interface HealthResponse {
  status: 'ok';
  database: 'up';
}
