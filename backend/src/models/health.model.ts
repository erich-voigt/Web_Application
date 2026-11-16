export interface HealthStatus {
  status: "ok";
  service: string;
  timestamp: string;
}

export function getHealthStatus(): HealthStatus {
  return {
    status: "ok",
    service: "web-application-api",
    timestamp: new Date().toISOString(),
  };
}
