export const zonaHorariaCobranza = 'America/Chihuahua';

export const metodosPago = ['TRANSFERENCIA', 'EFECTIVO', 'CHEQUE', 'TARJETA'];

export const etiquetaMetodoPago = {
	TRANSFERENCIA: 'Transferencia',
	EFECTIVO: 'Efectivo',
	CHEQUE: 'Cheque',
	TARJETA: 'Tarjeta'
};

const fechaPattern = /^\d{4}-\d{2}-\d{2}$/;

export function fechaHoyCobranza(ahora = new Date()) {
	return new Intl.DateTimeFormat('en-CA', { timeZone: zonaHorariaCobranza }).format(ahora);
}

export function formatoFechaCobranza(valor) {
	return new Intl.DateTimeFormat('es-MX', {
		dateStyle: 'medium',
		timeZone: zonaHorariaCobranza
	}).format(new Date(valor));
}

export function fechaCalendarioValida(valor) {
	if (!fechaPattern.test(valor)) return false;
	const [anio, mes, dia] = valor.split('-').map(Number);
	const comprobacion = new Date(Date.UTC(anio, mes - 1, dia));
	return (
		comprobacion.getUTCFullYear() === anio &&
		comprobacion.getUTCMonth() === mes - 1 &&
		comprobacion.getUTCDate() === dia
	);
}

export function diasAntiguedad(fechaEmision, hoy) {
	const emision = Date.parse(`${fechaEmision}T00:00:00.000Z`);
	const actual = Date.parse(`${hoy}T00:00:00.000Z`);
	return Math.round((actual - emision) / 86400000);
}

export function tonoAntiguedad(dias) {
	if (dias >= 31) return 'rojo';
	if (dias >= 15) return 'amarillo';
	return 'ninguno';
}

export function claseAntiguedad(dias) {
	if (dias >= 31) return 'bg-red-50';
	if (dias >= 15) return 'bg-yellow-50';
	return '';
}

export function etiquetaAntiguedad(dias) {
	if (dias >= 31) return 'Más de 30 días';
	if (dias >= 15) return '15 a 30 días';
	return '';
}

export function puedeRegistrarPago(estado) {
	return estado === 'APROBADA' || estado === 'FACTURADA';
}

export function clasePendiente(pagado, pendiente) {
	if (pendiente <= 0) return 'text-emerald-700';
	if (pagado <= 0) return 'text-rose-700';
	return 'text-amber-700';
}

export function centavosDeMonto(valor) {
	const texto = String(valor).trim();
	const negativo = texto.startsWith('-');
	const limpio = (negativo ? texto.slice(1) : texto).replace(',', '.');
	if (!/^\d+(\.\d+)?$/.test(limpio)) return Math.round(Number(valor) * 100);
	const [enteros, fraccion = ''] = limpio.split('.');
	const digitos = `${fraccion}000`.slice(0, 3);
	const centavos = Number(enteros) * 100 + Number(digitos.slice(0, 2));
	const ajuste = Number(digitos[2]) >= 5 ? 1 : 0;
	const total = centavos + ajuste;
	return negativo ? -total : total;
}

export function centavosDeCaptura(valor) {
	const texto = String(valor ?? '')
		.trim()
		.replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(texto)) return null;
	const [enteros, fraccion = ''] = texto.split('.');
	if (enteros.length > 10) return null;
	const centavos = Number(enteros) * 100 + Number(fraccion.padEnd(2, '0'));
	if (!Number.isSafeInteger(centavos) || centavos <= 0 || centavos > 999999999999) return null;
	return centavos;
}
