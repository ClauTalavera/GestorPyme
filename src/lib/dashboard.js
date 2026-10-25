import { zonaHorariaCobranza, centavosDeMonto } from '#lib/cobranza.js';
import { estadosCotizacion } from '#lib/cotizaciones.js';

export const estadosActivos = ['ENVIADA', 'APROBADA', 'FACTURADA'];

export const trazoEstado = {
	BORRADOR: 'stroke-blue-600',
	ENVIADA: 'stroke-yellow-500',
	APROBADA: 'stroke-green-600',
	RECHAZADA: 'stroke-red-600',
	FACTURADA: 'stroke-purple-600',
	PAGADA: 'stroke-slate-500'
};

function partesZona(fecha, timeZone) {
	const formato = new Intl.DateTimeFormat('en-US', {
		timeZone,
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

export function inicioDeMes(ahora = new Date(), timeZone = zonaHorariaCobranza) {
	const partes = partesZona(ahora, timeZone);
	const medianocheUtc = Date.UTC(Number(partes.year), Number(partes.month) - 1, 1);
	const referencia = new Date(medianocheUtc);
	const local = partesZona(referencia, timeZone);
	const localComoUtc = Date.UTC(
		Number(local.year),
		Number(local.month) - 1,
		Number(local.day),
		Number(local.hour),
		Number(local.minute),
		Number(local.second)
	);
	return new Date(medianocheUtc - (localComoUtc - referencia.getTime()));
}

export function inicioVentana(ahora = new Date(), meses = 6, timeZone = zonaHorariaCobranza) {
	const inicio = inicioDeMes(ahora, timeZone);
	const partes = partesZona(inicio, timeZone);
	const ancla = new Date(Date.UTC(Number(partes.year), Number(partes.month) - meses, 1, 12));
	return inicioDeMes(ancla, timeZone);
}

const mesesCortos = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export function mesesDeVentana(hoy, cantidad = 6) {
	const [anio, mes] = hoy.split('-').map(Number);
	const meses = [];
	for (let indice = cantidad - 1; indice >= 0; indice -= 1) {
		const fecha = new Date(Date.UTC(anio, mes - 1 - indice, 1, 12));
		meses.push({
			clave: fecha.toISOString().slice(0, 7),
			etiqueta: mesesCortos[fecha.getUTCMonth()]
		});
	}
	return meses;
}

export function etiquetaMes(hoy) {
	const [anio, mes] = hoy.split('-').map(Number);
	const texto = new Intl.DateTimeFormat('es-MX', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(Date.UTC(anio, mes - 1, 1, 12)));
	return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

export function entraEnFacturado(cotizacion, inicioMes) {
	return cotizacion.estado !== 'BORRADOR' && new Date(cotizacion.creadoEn) >= inicioMes;
}

export function sumarCentavos(valores) {
	return valores.reduce((suma, valor) => suma + centavosDeMonto(valor), 0);
}

export function pesos(centavos) {
	return centavos / 100;
}

export function claveMes(fecha) {
	return new Date(fecha).toISOString().slice(0, 7);
}

export function ingresosPorMes(pagos, meses) {
	const montos = Object.fromEntries(meses.map((mes) => [mes.clave, 0]));
	for (const pago of pagos) {
		const clave = claveMes(pago.fecha);
		if (clave in montos) montos[clave] += centavosDeMonto(pago.monto);
	}
	return meses.map((mes) => ({ ...mes, monto: pesos(montos[mes.clave]) }));
}

export function distribuirEstados(grupos) {
	const cantidades = Object.fromEntries(estadosCotizacion.map((estado) => [estado, 0]));
	for (const grupo of grupos) cantidades[grupo.estado] = grupo.cantidad;
	return estadosCotizacion.map((estado) => ({ estado, cantidad: cantidades[estado] ?? 0 }));
}

export function carteraDe(cotizaciones) {
	return cotizaciones.reduce((suma, cotizacion) => {
		const pagado = sumarCentavos(cotizacion.pagos.map((pago) => pago.monto));
		return suma + centavosDeMonto(cotizacion.total) - pagado;
	}, 0);
}

export function rankingPendiente(cotizaciones, limite = 3) {
	const porCliente = new Map();
	for (const cotizacion of cotizaciones) {
		const pagado = sumarCentavos(cotizacion.pagos.map((pago) => pago.monto));
		const pendiente = centavosDeMonto(cotizacion.total) - pagado;
		const actual = porCliente.get(cotizacion.cliente.id) ?? {
			id: cotizacion.cliente.id,
			nombre: cotizacion.cliente.nombre,
			pendiente: 0
		};
		actual.pendiente += pendiente;
		porCliente.set(cotizacion.cliente.id, actual);
	}

	return [...porCliente.values()]
		.filter((cliente) => cliente.pendiente > 0)
		.sort((a, b) => b.pendiente - a.pendiente || a.nombre.localeCompare(b.nombre, 'es-MX'))
		.slice(0, limite)
		.map((cliente) => ({ ...cliente, pendiente: pesos(cliente.pendiente) }));
}
