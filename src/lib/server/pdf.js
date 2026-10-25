import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { etiquetaEstado, formatoFecha, formatoMxn } from '#lib/clientes.js';

// Mismos datos provisionales del despacho que usa el correo de la cotización.
const despacho = {
	nombre: 'GestorPyme | Despacho Contable',
	telefono: '000 000 0000',
	correo: 'contacto@example.com'
};

const pagina = { ancho: 612, alto: 792, margen: 48 };
const colores = {
	indigo: rgb(79 / 255, 70 / 255, 229 / 255),
	indigoClaro: rgb(224 / 255, 231 / 255, 255 / 255),
	texto: rgb(15 / 255, 23 / 255, 42 / 255),
	secundario: rgb(71 / 255, 85 / 255, 105 / 255),
	suave: rgb(100 / 255, 116 / 255, 139 / 255),
	linea: rgb(226 / 255, 232 / 255, 240 / 255),
	fondo: rgb(248 / 255, 250 / 255, 252 / 255),
	blanco: rgb(1, 1, 1)
};

function logoPng() {
	try {
		return readFileSync(join(process.cwd(), 'static', 'logo-gestorpyme.png'));
	} catch {
		return null;
	}
}

function fechaLarga(valor) {
	return valor ? formatoFecha(`${valor}T12:00:00.000Z`) : '—';
}

function crearEscritor(documento, normal, negrita) {
	const permitidos = new Set(normal.getCharacterSet());
	const limpiar = (texto) =>
		Array.from(
			String(texto ?? '')
				.replace(/\s+/g, ' ')
				.trim()
		)
			.map((caracter) => (permitidos.has(caracter.codePointAt(0)) ? caracter : '?'))
			.join('');

	function partir(texto, fuente, tamano, anchoMaximo) {
		const lineas = [];
		for (const parrafo of String(texto ?? '').split(/\r?\n/)) {
			let linea = '';
			for (let palabra of limpiar(parrafo).split(' ').filter(Boolean)) {
				while (fuente.widthOfTextAtSize(palabra, tamano) > anchoMaximo) {
					let corte = palabra.length - 1;
					while (
						corte > 1 &&
						fuente.widthOfTextAtSize(palabra.slice(0, corte), tamano) > anchoMaximo
					) {
						corte -= 1;
					}
					if (linea) {
						lineas.push(linea);
						linea = '';
					}
					lineas.push(palabra.slice(0, corte));
					palabra = palabra.slice(corte);
				}
				const candidata = linea ? `${linea} ${palabra}` : palabra;
				if (fuente.widthOfTextAtSize(candidata, tamano) <= anchoMaximo) {
					linea = candidata;
				} else {
					lineas.push(linea);
					linea = palabra;
				}
			}
			lineas.push(linea);
		}
		return lineas.length ? lineas : [''];
	}

	return { documento, normal, negrita, limpiar, partir };
}

export async function generarPdfCotizacion(cotizacion, cliente) {
	const documento = await PDFDocument.create();
	documento.setTitle(`Cotización ${cotizacion.numero}`);
	documento.setAuthor(despacho.nombre);
	documento.setCreator('GestorPyme');
	documento.setProducer('GestorPyme');

	const normal = await documento.embedFont(StandardFonts.Helvetica);
	const negrita = await documento.embedFont(StandardFonts.HelveticaBold);
	const escritor = crearEscritor(documento, normal, negrita);
	const { limpiar, partir } = escritor;

	const bytesLogo = logoPng();
	const logo = bytesLogo ? await documento.embedPng(bytesLogo) : null;

	const { ancho, alto, margen } = pagina;
	const anchoUtil = ancho - margen * 2;
	const paginas = [];

	function dibujar(hoja, texto, x, y, opciones = {}) {
		const { fuente = normal, tamano = 10, color = colores.texto, alinear = 'izquierda' } = opciones;
		const limpio = limpiar(texto);
		const anchoTexto = fuente.widthOfTextAtSize(limpio, tamano);
		const posX = alinear === 'derecha' ? x - anchoTexto : x;
		hoja.drawText(limpio, { x: posX, y, size: tamano, font: fuente, color });
	}

	function nuevaPagina(primera) {
		const hoja = documento.addPage([ancho, alto]);
		paginas.push(hoja);
		if (!primera) return { hoja, y: alto - margen };

		hoja.drawRectangle({ x: 0, y: alto - 96, width: ancho, height: 96, color: colores.indigo });
		hoja.drawRectangle({
			x: margen,
			y: alto - 76,
			width: 56,
			height: 56,
			color: colores.blanco
		});
		if (logo) {
			const alturaLogo = 44;
			const anchoLogo = (logo.width / logo.height) * alturaLogo;
			hoja.drawImage(logo, {
				x: margen + (56 - anchoLogo) / 2,
				y: alto - 76 + 6,
				width: anchoLogo,
				height: alturaLogo
			});
		}
		dibujar(hoja, 'GestorPyme', margen + 70, alto - 50, {
			fuente: negrita,
			tamano: 20,
			color: colores.blanco
		});
		dibujar(hoja, 'Despacho contable', margen + 70, alto - 68, {
			tamano: 10,
			color: colores.indigoClaro
		});
		dibujar(hoja, 'COTIZACIÓN', ancho - margen, alto - 44, {
			fuente: negrita,
			tamano: 11,
			color: colores.indigoClaro,
			alinear: 'derecha'
		});
		dibujar(hoja, cotizacion.numero, ancho - margen, alto - 66, {
			fuente: negrita,
			tamano: 20,
			color: colores.blanco,
			alinear: 'derecha'
		});
		return { hoja, y: alto - 96 - 32 };
	}

	let { hoja, y } = nuevaPagina(true);

	// Datos del cliente y de la cotización.
	const columnaDerecha = margen + anchoUtil / 2 + 16;
	const anchoColumna = anchoUtil / 2 - 16;
	dibujar(hoja, 'CLIENTE', margen, y, { fuente: negrita, tamano: 9, color: colores.indigo });
	dibujar(hoja, 'DATOS DE LA COTIZACIÓN', columnaDerecha, y, {
		fuente: negrita,
		tamano: 9,
		color: colores.indigo
	});

	const datosCliente = [
		{ texto: cliente.nombre || cotizacion.cliente.nombre, fuente: negrita, tamano: 12 },
		cotizacion.cliente.empresa && { texto: cotizacion.cliente.empresa },
		{ texto: cotizacion.cliente.correo, color: colores.secundario },
		cliente.rfc && { texto: `RFC: ${cliente.rfc}`, color: colores.secundario },
		cliente.telefono && { texto: `Teléfono: ${cliente.telefono}`, color: colores.secundario },
		cliente.direccion && { texto: cliente.direccion, color: colores.secundario }
	].filter(Boolean);

	let yCliente = y - 18;
	for (const dato of datosCliente) {
		const tamano = dato.tamano ?? 10;
		for (const linea of partir(dato.texto, dato.fuente ?? normal, tamano, anchoColumna)) {
			dibujar(hoja, linea, margen, yCliente, {
				fuente: dato.fuente ?? normal,
				tamano,
				color: dato.color ?? colores.texto
			});
			yCliente -= tamano + 4;
		}
	}

	const datosCotizacion = [
		['Número', cotizacion.numero],
		['Fecha', fechaLarga(cotizacion.fecha)],
		['Vencimiento', fechaLarga(cotizacion.vencimiento)],
		['Estado', etiquetaEstado(cotizacion.estado)]
	];
	let yDatos = y - 18;
	for (const [etiqueta, valor] of datosCotizacion) {
		dibujar(hoja, etiqueta, columnaDerecha, yDatos, { tamano: 10, color: colores.suave });
		dibujar(hoja, valor, ancho - margen, yDatos, {
			fuente: negrita,
			tamano: 10,
			alinear: 'derecha'
		});
		yDatos -= 16;
	}

	y = Math.min(yCliente, yDatos) - 16;

	// Tabla de conceptos.
	// Bordes derechos de las columnas numéricas, con espacio para importes de siete cifras.
	const columnas = {
		descripcion: margen + 10,
		cantidad: 372,
		precio: 462,
		subtotal: ancho - margen - 10
	};
	const anchoDescripcion = 270;

	function encabezadoTabla() {
		hoja.drawRectangle({
			x: margen,
			y: y - 8,
			width: anchoUtil,
			height: 26,
			color: colores.fondo,
			borderColor: colores.linea,
			borderWidth: 0.5
		});
		const base = y + 1;
		dibujar(hoja, 'Descripción', columnas.descripcion, base, {
			fuente: negrita,
			tamano: 9,
			color: colores.secundario
		});
		dibujar(hoja, 'Cantidad', columnas.cantidad, base, {
			fuente: negrita,
			tamano: 9,
			color: colores.secundario,
			alinear: 'derecha'
		});
		dibujar(hoja, 'Precio unitario', columnas.precio, base, {
			fuente: negrita,
			tamano: 9,
			color: colores.secundario,
			alinear: 'derecha'
		});
		dibujar(hoja, 'Subtotal', columnas.subtotal, base, {
			fuente: negrita,
			tamano: 9,
			color: colores.secundario,
			alinear: 'derecha'
		});
		y -= 26;
	}

	encabezadoTabla();
	for (const concepto of cotizacion.conceptos) {
		const lineas = partir(concepto.descripcion, normal, 10, anchoDescripcion);
		const altoFila = lineas.length * 14 + 12;
		if (y - altoFila < margen + 80) {
			({ hoja, y } = nuevaPagina(false));
			encabezadoTabla();
		}
		const base = y - 12;
		lineas.forEach((linea, indice) => {
			dibujar(hoja, linea, columnas.descripcion, base - indice * 14, { tamano: 10 });
		});
		dibujar(hoja, String(concepto.cantidad), columnas.cantidad, base, {
			alinear: 'derecha'
		});
		dibujar(hoja, formatoMxn(concepto.precioUnitario), columnas.precio, base, {
			alinear: 'derecha'
		});
		dibujar(hoja, formatoMxn(concepto.subtotal), columnas.subtotal, base, {
			alinear: 'derecha'
		});
		y -= altoFila;
		hoja.drawLine({
			start: { x: margen, y },
			end: { x: ancho - margen, y },
			thickness: 0.5,
			color: colores.linea
		});
	}

	// Totales.
	if (y - 100 < margen + 40) ({ hoja, y } = nuevaPagina(false));
	y -= 24;
	const xEtiqueta = ancho - margen - 190;
	for (const [etiqueta, valor] of [
		['Subtotal', cotizacion.subtotal],
		['IVA (16%)', cotizacion.iva]
	]) {
		dibujar(hoja, etiqueta, xEtiqueta, y, { color: colores.secundario });
		dibujar(hoja, formatoMxn(valor), ancho - margen - 10, y, { alinear: 'derecha' });
		y -= 18;
	}
	hoja.drawRectangle({
		x: xEtiqueta - 10,
		y: y - 10,
		width: 200 + 0,
		height: 30,
		color: colores.indigo
	});
	dibujar(hoja, 'Total', xEtiqueta, y, { fuente: negrita, tamano: 12, color: colores.blanco });
	dibujar(hoja, formatoMxn(cotizacion.total), ancho - margen - 10, y, {
		fuente: negrita,
		tamano: 12,
		color: colores.blanco,
		alinear: 'derecha'
	});
	y -= 40;

	// Notas.
	if (cotizacion.notas) {
		const lineasNotas = partir(cotizacion.notas, normal, 10, anchoUtil);
		if (y - 30 < margen + 40) ({ hoja, y } = nuevaPagina(false));
		dibujar(hoja, 'NOTAS', margen, y, { fuente: negrita, tamano: 9, color: colores.indigo });
		y -= 16;
		for (const linea of lineasNotas) {
			if (y < margen + 40) ({ hoja, y } = nuevaPagina(false));
			dibujar(hoja, linea, margen, y, { color: colores.secundario });
			y -= 14;
		}
	}

	// Pie de página con los datos del despacho y la numeración.
	paginas.forEach((hojaActual, indice) => {
		hojaActual.drawLine({
			start: { x: margen, y: margen + 22 },
			end: { x: ancho - margen, y: margen + 22 },
			thickness: 0.5,
			color: colores.linea
		});
		dibujar(hojaActual, despacho.nombre, margen, margen + 8, {
			fuente: negrita,
			tamano: 9
		});
		dibujar(
			hojaActual,
			`Tel. ${despacho.telefono}  ·  ${despacho.correo}`,
			margen + 190,
			margen + 8,
			{ tamano: 9, color: colores.suave }
		);
		dibujar(hojaActual, `Página ${indice + 1} de ${paginas.length}`, ancho - margen, margen + 8, {
			tamano: 9,
			color: colores.suave,
			alinear: 'derecha'
		});
	});

	return documento.save();
}
