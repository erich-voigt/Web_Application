export function getHealthStatus() {
    return {
        status: "ok",
        service: "web-application-api",
        timestamp: new Date().toISOString(),
    };
}
