import { centavosDeMonto, fechaHoyCobranza, zonaHorariaCobranza } from '#lib/cobranza.js';

// Cotizaciones que pueden recibir un recordatorio: las mismas que muestra Cobranza.
export const estadosConRecordatorio = ['APROBADA', 'FACTURADA'];

// El historial guarda cada recordatorio como una entrada con una nota fija.
export const prefijoRecordatorio = 'Recordatorio de pago';
export const notaRecordatorioEnProceso = 'Recordatorio de pago en proceso';
export const prefijoRecordatorioEnviado = 'Recordatorio de pago enviado';
export const notaRecordatorioFallido =
	'Recordatorio de pago no enviado. El correo no pudo enviarse.';

export function notaRecordatorioEnviado(correo) {
	return `${prefijoRecordatorioEnviado} a ${correo}`;
}

export function esRecordatorio(registro) {
	return typeof registro?.nota === 'string' && registro.nota.startsWith(prefijoRecordatorio);
}

export function correoValido(correo) {
	return typeof correo === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
}

export function saldoPendienteCentavos(total, pagos) {
	const pagado = pagos.reduce((suma, pago) => suma + centavosDeMonto(pago.monto), 0);
	return { total: centavosDeMonto(total), pagado, pendiente: centavosDeMonto(total) - pagado };
}

function partesZona(fecha) {
	const formato = new Intl.DateTimeFormat('en-US', {
		timeZone: zonaHorariaCobranza,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	});
	const partes = {};
	for (const parte of formato.formatToParts(fecha)) {
		if (parte.type !== 'literal') partes[parte.type] = parte.value;
	}
	if (partes.hour === '24') partes.hour = '00';
	return partes;
}

// Medianoche de Chihuahua del día de `ahora`. Marca el inicio del "día" del límite diario.
export function inicioDeDiaCobranza(ahora = new Date()) {
	const [anio, mes, dia] = fechaHoyCobranza(ahora).split('-').map(Number);
	const medianocheUtc = Date.UTC(anio, mes - 1, dia);
	const local = partesZona(new Date(medianocheUtc));
	const localComoUtc = Date.UTC(
		Number(local.year),
		Number(local.month) - 1,
		Number(local.day),
		Number(local.hour),
		Number(local.minute),
		Number(local.second)
	);
	return new Date(medianocheUtc - (localComoUtc - medianocheUtc));
}

export function formatoFechaHora(valor) {
	return new Intl.DateTimeFormat('es-MX', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: zonaHorariaCobranza
	}).format(new Date(valor));
}
