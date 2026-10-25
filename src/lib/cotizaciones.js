export const estadosCotizacion = [
	'BORRADOR',
	'ENVIADA',
	'APROBADA',
	'RECHAZADA',
	'FACTURADA',
	'PAGADA'
];

export const etiquetaEstadoCotizacion = {
	BORRADOR: 'Borrador',
	ENVIADA: 'Enviada',
	APROBADA: 'Aprobada',
	RECHAZADA: 'Rechazada',
	FACTURADA: 'Facturada',
	PAGADA: 'Pagada'
};

export const colorEstadoCotizacion = {
	BORRADOR: 'bg-blue-100 text-blue-800',
	ENVIADA: 'bg-yellow-100 text-yellow-900',
	APROBADA: 'bg-green-100 text-green-800',
	RECHAZADA: 'bg-red-100 text-red-800',
	FACTURADA: 'bg-purple-100 text-purple-800',
	PAGADA: 'bg-slate-200 text-slate-700'
};

export const transicionesCotizacion = {
	BORRADOR: ['ENVIADA'],
	ENVIADA: ['APROBADA', 'RECHAZADA'],
	APROBADA: ['FACTURADA', 'RECHAZADA'],
	FACTURADA: [],
	RECHAZADA: [],
	PAGADA: []
};

export function puedeTransicionar(actual, destino) {
	return (transicionesCotizacion[actual] ?? []).includes(destino);
}

export function fechaCampo(valor) {
	return new Date(valor).toISOString().slice(0, 10);
}

function centavosDePrecio(precio) {
	return Math.round(Number(precio) * 100);
}

export function subtotalConceptoCentavos(cantidad, precioUnitario) {
	return Math.round(Number(cantidad) * centavosDePrecio(precioUnitario));
}

export function pesosDesdeCentavos(centavos) {
	const absoluto = Math.abs(centavos);
	const enteros = Math.floor(absoluto / 100);
	const fraccion = String(absoluto % 100).padStart(2, '0');
	return `${centavos < 0 ? '-' : ''}${enteros}.${fraccion}`;
}

export function calcularCotizacion(conceptos) {
	const filas = conceptos.map((concepto) => {
		const subtotal = subtotalConceptoCentavos(concepto.cantidad, concepto.precioUnitario);
		return { ...concepto, subtotalCentavos: subtotal };
	});
	const subtotal = filas.reduce((suma, fila) => suma + fila.subtotalCentavos, 0);
	const iva = Math.round((subtotal * 16) / 100);
	return {
		filas,
		subtotalCentavos: subtotal,
		ivaCentavos: iva,
		totalCentavos: subtotal + iva
	};
}
