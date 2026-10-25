import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resend } from 'resend';
import { FROM_EMAIL, RESEND_API_KEY } from '$app/env/private';
import { formatoMxn } from '#lib/clientes.js';

const despacho = {
	nombre: 'GestorPyme | Despacho Contable',
	telefono: '000 000 0000',
	correo: 'contacto@example.com'
};

function claveResend() {
	return RESEND_API_KEY || process.env.RESEND_API_KEY || '';
}

function remitente() {
	return FROM_EMAIL || process.env.FROM_EMAIL || '';
}

export function correoConfigurado() {
	return Boolean(claveResend() && remitente());
}

function escapar(valor) {
	return String(valor ?? '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

export function notaDeFalloCorreo(motivo) {
	if (motivo === 'sin-configurar') {
		return 'El correo no se envió porque el servicio todavía no está configurado.';
	}
	if (motivo === 'error') return 'El correo no pudo enviarse.';
	return '';
}

function logoInline() {
	try {
		return {
			filename: 'logo-gestorpyme.png',
			content: readFileSync(join(process.cwd(), 'static', 'logo-gestorpyme.png')),
			contentType: 'image/png',
			contentId: 'logo-gestorpyme'
		};
	} catch {
		return null;
	}
}

function cabeceraDocumento(marca) {
	return `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
<tr><td style="background:#4f46e5;padding:20px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;">${marca}</td>
<td style="color:#ffffff;font-size:18px;font-weight:700;line-height:1.2;">${escapar(despacho.nombre)}</td>
</tr></table>
</td></tr>`;
}

function tablaConceptos(conceptos) {
	const filas = conceptos
		.map(
			(concepto) => `<tr>
				<td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapar(concepto.descripcion)}</td>
				<td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;color:#0f172a;">${escapar(concepto.cantidad)}</td>
				<td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;color:#0f172a;">${escapar(formatoMxn(concepto.precioUnitario))}</td>
				<td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;color:#0f172a;">${escapar(formatoMxn(concepto.subtotal))}</td>
			</tr>`
		)
		.join('');
	return `<tr><td style="padding:8px 32px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
<thead>
<tr>
<th align="left" style="padding:8px 12px;background:#f8fafc;color:#475569;font-size:12px;">Descripción</th>
<th align="right" style="padding:8px 12px;background:#f8fafc;color:#475569;font-size:12px;">Cantidad</th>
<th align="right" style="padding:8px 12px;background:#f8fafc;color:#475569;font-size:12px;">Precio</th>
<th align="right" style="padding:8px 12px;background:#f8fafc;color:#475569;font-size:12px;">Subtotal</th>
</tr>
</thead>
<tbody>${filas}</tbody>
</table>
</td></tr>`;
}

function bloqueTotales(cotizacion) {
	return `<tr><td style="padding:16px 32px 0;">
<table role="presentation" align="right" cellpadding="0" cellspacing="0">
<tr><td style="padding:2px 0;color:#475569;font-size:14px;">Subtotal</td><td style="padding:2px 0 2px 24px;text-align:right;color:#0f172a;font-size:14px;">${escapar(formatoMxn(cotizacion.subtotal))}</td></tr>
<tr><td style="padding:2px 0;color:#475569;font-size:14px;">IVA 16%</td><td style="padding:2px 0 2px 24px;text-align:right;color:#0f172a;font-size:14px;">${escapar(formatoMxn(cotizacion.iva))}</td></tr>
<tr><td style="padding:6px 0 0;color:#0f172a;font-size:16px;font-weight:700;">Total</td><td style="padding:6px 0 0 24px;text-align:right;color:#0f172a;font-size:16px;font-weight:700;">${escapar(formatoMxn(cotizacion.total))}</td></tr>
</table>
</td></tr>`;
}

function pieDocumento() {
	return `<tr><td style="padding:28px 32px;border-top:1px solid #e2e8f0;margin-top:24px;">
<p style="margin:0;color:#0f172a;font-size:14px;font-weight:700;">${escapar(despacho.nombre)}</p>
<p style="margin:6px 0 0;color:#475569;font-size:13px;line-height:1.5;">Teléfono: ${escapar(despacho.telefono)}<br>Correo: ${escapar(despacho.correo)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function htmlCotizacionEnviada(cotizacion) {
	const enlace = typeof cotizacion.enlaceInterno === 'string' ? cotizacion.enlaceInterno : '';
	const boton = enlace
		? `<tr><td style="padding:8px 32px 0;">
			<a href="${escapar(enlace)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 18px;border-radius:8px;">Ver cotización</a>
			<p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:#64748b;">Uso interno del despacho. Este enlace abre la cotización en GestorPyme y requiere iniciar sesión. No es un acceso para el cliente.</p>
		</td></tr>`
		: `<tr><td style="padding:8px 32px 0;">
			<p style="margin:0;font-size:13px;line-height:1.5;color:#64748b;">La cotización se consulta dentro de GestorPyme. El acceso requiere iniciar sesión y no está disponible para el cliente.</p>
		</td></tr>`;
	const marca = cotizacion.incluyeLogo
		? `<img src="cid:logo-gestorpyme" alt="" width="40" height="40" style="display:block;border:0;border-radius:8px;background:#ffffff;" />`
		: '';

	return `${cabeceraDocumento(marca)}
<tr><td style="padding:28px 32px 8px;color:#0f172a;font-size:16px;line-height:1.5;">
Hola ${escapar(cotizacion.cliente.nombre)}:
<p style="margin:12px 0 0;">Le enviamos la cotización <strong>${escapar(cotizacion.numero)}</strong>.</p>
</td></tr>
${tablaConceptos(cotizacion.conceptos)}
${bloqueTotales(cotizacion)}
${cotizacion.notas ? `<tr><td style="padding:20px 32px 0;color:#334155;font-size:14px;line-height:1.5;">${escapar(cotizacion.notas)}</td></tr>` : ''}
${boton}
${pieDocumento()}`;
}

export async function enviarCotizacionEnviada(cotizacion) {
	if (!correoConfigurado()) {
		return { enviado: false, motivo: 'sin-configurar' };
	}

	const logo = logoInline();
	try {
		const resend = new Resend(claveResend());
		const { error } = await resend.emails.send({
			from: remitente(),
			to: cotizacion.cliente.correo,
			subject: `Cotización ${cotizacion.numero}`,
			html: htmlCotizacionEnviada({ ...cotizacion, incluyeLogo: Boolean(logo) }),
			attachments: logo ? [logo] : undefined
		});
		if (error) return { enviado: false, motivo: 'error' };
		return { enviado: true, motivo: 'enviado' };
	} catch {
		return { enviado: false, motivo: 'error' };
	}
}

// Correo al cliente cuando su cotización se aprueba (US-018).
// La cotización no guarda una fecha estimada de inicio, así que el correo no la incluye.
export function htmlCotizacionAprobada(cotizacion) {
	const marca = cotizacion.incluyeLogo
		? `<img src="cid:logo-gestorpyme" alt="" width="40" height="40" style="display:block;border:0;border-radius:8px;background:#ffffff;" />`
		: '';

	return `${cabeceraDocumento(marca)}
<tr><td style="padding:28px 32px 8px;color:#0f172a;font-size:16px;line-height:1.5;">
Hola ${escapar(cotizacion.cliente.nombre)}:
<p style="margin:12px 0 0;font-size:20px;font-weight:700;line-height:1.3;color:#4f46e5;">¡Buenas noticias! Su cotización fue aprobada.</p>
<p style="margin:12px 0 0;">Nos da mucho gusto informarle que la cotización <strong>${escapar(cotizacion.numero)}</strong> ha sido aprobada y su proyecto ya está en marcha. Gracias por su confianza.</p>
<p style="margin:12px 0 0;">Nuestro equipo se pondrá en contacto con usted para coordinar los siguientes pasos. Le dejamos el resumen de lo aprobado.</p>
</td></tr>
${tablaConceptos(cotizacion.conceptos)}
${bloqueTotales(cotizacion)}
${pieDocumento()}`;
}

export async function enviarCotizacionAprobada(cotizacion) {
	if (!correoConfigurado()) {
		return { enviado: false, motivo: 'sin-configurar' };
	}

	const logo = logoInline();
	try {
		const resend = new Resend(claveResend());
		const { error } = await resend.emails.send({
			from: remitente(),
			to: cotizacion.cliente.correo,
			subject: `¡Su cotización ${cotizacion.numero} fue aprobada!`,
			html: htmlCotizacionAprobada({ ...cotizacion, incluyeLogo: Boolean(logo) }),
			attachments: logo ? [logo] : undefined
		});
		if (error) return { enviado: false, motivo: 'error' };
		return { enviado: true, motivo: 'enviado' };
	} catch {
		return { enviado: false, motivo: 'error' };
	}
}
