/**
 * Costo fijo del envío a domicilio (paquetería, a todo México), en MXN.
 * Vive aquí y no en el carrito porque cartStore es "use client": una ficha
 * de producto (componente de servidor) que lo importara de ahí recibiría una
 * referencia de cliente, no el número. El carrito lo re-exporta.
 */
export const COSTO_ENVIO = 80;
