-- PROVISIONAL solo para el entorno de pruebas: deploy/initdb no carga 22 de los 39 estados
-- de Catalogo_api/database/migrations/20260520_221642_estados.go. Ver la issue del catalogo.
INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('documento', 'pendiente',  'Documento recibido, pendiente de revisión por el equipo'),
		    ('documento', 'verificado', 'Documento revisado y aprobado correctamente'),
		    ('documento', 'rechazado',  'Documento rechazado por inconsistencias o ilegibilidad') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('certificacion', 'pendiente',  'Certificación enviada, en espera de validación'),
		    ('certificacion', 'validado',   'Certificación verificada y marcada como válida'),
		    ('certificacion', 'rechazado',  'Certificación no aprobada por la plataforma') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('oferta', 'activa',   'Oferta publicada y visible para los empleados'),
		    ('oferta', 'pausada',  'Oferta temporalmente ocultada por el empleador'),
		    ('oferta', 'cerrada',  'Oferta cerrada: ya no acepta postulaciones'),
		    ('oferta', 'borrada',  'Oferta eliminada por el empleador o administrador') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('postulacion', 'pendiente',  'Postulación enviada y en espera de revisión'),
		    ('postulacion', 'revisando',  'El empleador está evaluando activamente la postulación'),
		    ('postulacion', 'aceptado',   'Postulación aprobada, se procede a contratación'),
		    ('postulacion', 'rechazado',  'Postulación no fue aceptada por el empleador'),
		    ('postulacion', 'cancelado',  'El empleado retiró su postulación antes de recibir respuesta') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('contratacion', 'activa',     'Contratación en curso, servicio siendo prestado'),
		    ('contratacion', 'completada', 'Servicio finalizado correctamente por ambas partes'),
		    ('contratacion', 'cancelada',  'Contratación cancelada antes o durante la prestación') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('carrito', 'activo',     'Carrito con productos seleccionados pendientes de pago'),
		    ('carrito', 'pagado',     'Carrito procesado y convertido en pedido pagado'),
		    ('carrito', 'abandonado', 'Carrito sin actividad por más de 24 horas') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('pedido', 'pendiente',   'Pedido generado, en espera de confirmación de pago'),
		    ('pedido', 'pagado',      'Pago confirmado, pedido listo para despacho'),
		    ('pedido', 'enviado',     'Pedido entregado al operador logístico'),
		    ('pedido', 'entregado',   'Pedido recibido satisfactoriamente por el cliente'),
		    ('pedido', 'cancelado',   'Pedido cancelado antes del despacho'),
		    ('pedido', 'reembolsado', 'Pago devuelto al cliente por devolución o inconveniente') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('pago', 'pendiente',   'Pago iniciado, esperando respuesta de la pasarela'),
		    ('pago', 'procesando',  'Pago en proceso de verificación bancaria'),
		    ('pago', 'aprobado',    'Pago aprobado y fondos debitados exitosamente'),
		    ('pago', 'rechazado',   'Pago rechazado por la entidad financiera'),
		    ('pago', 'reembolsado', 'Monto devuelto al usuario por error o cancelación') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('suscripcion', 'activa',    'Suscripción vigente con todos los beneficios del plan activos'),
		    ('suscripcion', 'cancelada', 'Suscripción cancelada por el usuario antes de su vencimiento'),
		    ('suscripcion', 'expirada',  'Suscripción vencida sin renovación automática') ON CONFLICT (contexto, nombre) DO NOTHING;

		INSERT INTO catalogo.estados (contexto, nombre, descripcion) VALUES
		    ('reporte', 'abierto',     'Reporte registrado, pendiente de atención por soporte'),
		    ('reporte', 'en_revision', 'Un agente de soporte está analizando el caso'),
		    ('reporte', 'respondido',  'El equipo de soporte envió respuesta al usuario'),
		    ('reporte', 'cerrado',     'Caso resuelto y cerrado por soporte o el usuario') ON CONFLICT (contexto, nombre) DO NOTHING;
