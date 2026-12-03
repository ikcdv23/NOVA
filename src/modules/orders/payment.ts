// Ninguna simulación puede habilitar cobros en producción.
export function simulationEnabled() {
  return process.env.NODE_ENV !== 'production' && process.env.PAYMENT_MODE === 'simulation';
}
export function checkoutAvailable() {
  return simulationEnabled();
}
