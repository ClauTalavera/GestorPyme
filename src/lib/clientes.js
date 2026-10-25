const rfcPattern = /^[A-Z0-9]{12,13}$/;

export function normalizarBusqueda(valor) {
	return (valor ?? '').toLocaleLowerCase('es-MX').normalize('NFD').replace(/\p{M}/gu, '');
}

export function formatoFecha(valor) {
	return new Intl.DateTimeFormat('es-MX', {
		dateStyle: 'medium',
		timeZone: 'America/Mexico_City'
	}).format(new Date(valor));
}

export function formatoMxn(valor) {
	return new Intl.NumberFormat('es-MX', {
		style: 'currency',
		currency: 'MXN',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(valor);
}

const estados = {
	BORRADOR: 'Borrador',
	ENVIADA: 'Enviada',
	APROBADA: 'Aprobada',
	RECHAZADA: 'Rechazada',
	FACTURADA: 'Facturada',
	PAGADA: 'Pagada'
};

export function etiquetaEstado(estado) {
	return estados[estado] ?? estado;
}

export function rfcEsValido(valor) {
	return rfcPattern.test(valor);
}
