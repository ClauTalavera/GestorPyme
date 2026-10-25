import { centavosDeMonto, zonaHorariaCobranza } from '#lib/cobranza.js';
import { etiquetaMes, inicioDeMes } from '#lib/dashboard.js';

const mesPattern = /^20\d{2}-(0[1-9]|1[0-2])$/;
const maximoMeses = 120;

export const encabezadosCsv = [
	'Cliente',
	'Cotizaciones',
	'Monto total',
	'Monto cobrado',
	'% del total del mes'
];

// Devuelve el mes pedido (AAAA-MM) o, si no es válido o es futuro, el mes actual.
export function normalizarMes(valor, hoy) {
	const actual = hoy.slice(0, 7);
	if (typeof valor !== 'string' || !mesPattern.test(valor) || valor > actual) return actual;
	return valor;
}

export function normalizarOrden(valor) {
	return valor === 'asc' ? 'asc' : 'desc';
}

// Inicio del mes pedido y del mes siguiente, a medianoche de Chihuahua.
export function rangoDeMes(clave) {
	const [anio, mes] = clave.split('-').map(Number);
	return {
		inicio: inicioDeMes(new Date(Date.UTC(anio, mes - 1, 15, 12))),
		fin: inicioDeMes(new Date(Date.UTC(anio, mes, 15, 12)))
	};
}

export function claveMesChihuahua(fecha) {
	return new Intl.DateTimeFormat('en-CA', { timeZone: zonaHorariaCobranza })
		.format(new Date(fecha))
		.slice(0, 7);
}

// Lista de meses para el selector, del más reciente al más antiguo.
export function mesesDisponibles(masAntiguo, actual, seleccionado) {
	const [anioActual, mesActual] = actual.split('-').map(Number);
	const limite = [masAntiguo, seleccionado, actual].reduce((menor, clave) =>
		clave < menor ? clave : menor
	);
	const meses = [];
	for (let indice = 0; indice < maximoMeses; indice += 1) {
		const fecha = new Date(Date.UTC(anioActual, mesActual - 1 - indice, 1, 12));
		const clave = fecha.toISOString().slice(0, 7);
		if (clave < limite) break;
		meses.push({ clave, etiqueta: etiquetaMes(`${clave}-01`) });
	}
	return meses;
}

export function porcentajeDelMes(centavos, totalMes) {
	if (totalMes <= 0) return 0;
	return Math.round((centavos * 1000) / totalMes) / 10;
}

export function formatoPorcentaje(valor) {
	const numero = new Intl.NumberFormat('es-MX', {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	}).format(valor);
	return `${numero} %`;
}

// Agrupa por cliente. Los montos van en centavos enteros.
// Total y cantidad: cotizaciones que no son borrador y se crearon en el mes
// (mismo criterio que "Total facturado este mes" del tablero).
// Cobrado: pagos con fecha dentro del mes (mismo criterio que "Total cobrado este mes").
export function construirReporte({ cotizaciones, pagos, orden = 'desc' }) {
	const porCliente = new Map();
	const filaDe = (cliente) => {
		let fila = porCliente.get(cliente.id);
		if (!fila) {
			fila = { id: cliente.id, nombre: cliente.nombre, cotizaciones: 0, total: 0, cobrado: 0 };
			porCliente.set(cliente.id, fila);
		}
		return fila;
	};

	for (const cotizacion of cotizaciones) {
		const fila = filaDe(cotizacion.cliente);
		fila.cotizaciones += 1;
		fila.total += centavosDeMonto(cotizacion.total);
	}
	for (const pago of pagos) {
		filaDe(pago.cotizacion.cliente).cobrado += centavosDeMonto(pago.monto);
	}

	const sentido = orden === 'asc' ? 1 : -1;
	const filas = [...porCliente.values()].sort(
		(a, b) => sentido * (a.total - b.total) || a.nombre.localeCompare(b.nombre, 'es-MX')
	);

	const totales = filas.reduce(
		(suma, fila) => ({
			cotizaciones: suma.cotizaciones + fila.cotizaciones,
			total: suma.total + fila.total,
			cobrado: suma.cobrado + fila.cobrado
		}),
		{ cotizaciones: 0, total: 0, cobrado: 0 }
	);

	return {
		filas: filas.map((fila) => ({
			...fila,
			porcentaje: porcentajeDelMes(fila.total, totales.total)
		})),
		totales: { ...totales, porcentaje: totales.total > 0 ? 100 : 0 }
	};
}

// 123456 -> "1234.56" sin pasar por decimales flotantes.
export function textoDeCentavos(centavos) {
	const negativo = centavos < 0;
	const absoluto = Math.abs(centavos);
	const enteros = Math.trunc(absoluto / 100);
	const fraccion = String(absoluto % 100).padStart(2, '0');
	return `${negativo ? '-' : ''}${enteros}.${fraccion}`;
}

// Escapa una celda para CSV y evita que Excel la lea como fórmula.
export function celdaCsv(valor) {
	let texto = String(valor ?? '');
	if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
	if (/[",\r\n]/.test(texto)) texto = `"${texto.replaceAll('"', '""')}"`;
	return texto;
}

export function csvDeReporte({ filas, totales }) {
	const lineas = [encabezadosCsv, ...filas.map(filaCsv), filaCsv({ nombre: 'Total', ...totales })];
	// El BOM hace que Excel muestre bien los acentos.
	return `\uFEFF${lineas.map((linea) => linea.map(celdaCsv).join(',')).join('\r\n')}\r\n`;
}

function filaCsv(fila) {
	if (Array.isArray(fila)) return fila;
	return [
		fila.nombre,
		fila.cotizaciones,
		textoDeCentavos(fila.total),
		textoDeCentavos(fila.cobrado),
		fila.porcentaje.toFixed(1)
	];
}

export function nombreArchivoCsv(clave) {
	return `Reporte-mensual-${clave}.csv`;
}
