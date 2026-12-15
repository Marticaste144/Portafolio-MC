# Product

<!-- impeccable:product-schema 1 -->

> Escrito en el Bloque 1 a partir del prompt integral del Bloque 0 (confirmado por Martina el 15/12/2026). Lo marcado **[a confirmar]** es inferencia y no debe tratarse como decisión tomada.

## Platform

web

## Users

- **Potenciales clientes sin conocimientos técnicos**: dueñas y dueños de negocios (centros de pilates, consultorios, peluquerías, comercios, etc.) que buscan una web o un sistema de gestión y necesitan entender qué se puede hacer, ver trabajos reales y pedir un presupuesto sin fricción.
- **Reclutadores y equipos técnicos**: evalúan capacidad real de diseño e ingeniería; leen proyectos, stack, rol y CV.
- **Martina (área privada)**: administra solicitudes, clientes, proyectos, cobros, vencimientos y presupuestos durante varias horas al día, desde computadora y celular.

## Product Purpose

Una plataforma con dos áreas conectadas:

1. **Portafolio público**: carta de presentación, exhibición de proyectos reales, servicios, captación de clientes mediante un cotizador guiado (no una calculadora de precios) y recurso para oportunidades laborales.
2. **Administración privada**: gestión integral del negocio (solicitudes, seguimiento comercial, presupuestos en PDF con identidad fija, clientes, proyectos, mensualidades, dominios, gastos, métricas y contenido del portafolio).

Éxito: que un cliente entienda en segundos qué hace Martina y pida un presupuesto; que un equipo técnico perciba dominio de diseño y de ingeniería; que la administración sea cómoda de usar todos los días.

## Positioning

Martina diseña **y** desarrolla soluciones digitales a medida para negocios reales, de punta a punta: interfaz, sistema, integraciones de pago, despliegue y mantenimiento en producción. La formación (técnica en Programación, estudiante de Ingeniería en Sistemas) complementa esa experiencia; no la define.

## Operating Context

- Proyectos con clientes reales mantenidos en producción (ej.: MUV Gimnasia Postural, con pagos de Mercado Pago confirmados).
- Herramientas habituales: GitHub, Vercel, Supabase, Mercado Pago, Resend.
- Comunicación con clientes principalmente por WhatsApp; enlaces oficiales con mensaje precargado como primera etapa.
- Montos en pesos argentinos y dólares: nunca mezclarlos sin conversión explícita.

## Capabilities and Constraints

- Stack actual: Vite + React 19 + TypeScript + Tailwind CSS v4 + Framer Motion. Arquitectura propuesta en el Bloque 5 (pendiente de aprobación): Supabase (PostgreSQL + Auth + Storage con RLS) y funciones de servidor de Vercel para lo privilegiado. Ver `docs/arquitectura/README.md`. Todavía sin recursos remotos creados.
- Trabajo por bloques; cada bloque espera aprobación explícita.
- No hay reglas comerciales, financieras ni estados comerciales definitivos: se relevan con Martina.
- Seguridad desde el diseño: autorización del lado del servidor, nada sensible en el frontend, la publicación de contenido es siempre una acción explícita.
- Sin gastos, servicios externos ni despliegues sin autorización.

## Brand Commitments

- Marca personal **MC.**: las letras "MC" en Sora Bold (700, tracking −0.025em) y un punto cuadrado violeta `#7C3AED`. Es texto vivo (el punto de Sora es cuadrado). No se modifica su tipografía, proporción, composición ni color.
- El punto violeta puede usarse como recurso de identidad con función (indicadores, foco, progreso, transiciones).
- El nombre completo aparece donde corresponde para presentarse; no se repite por toda la página. El logo tampoco.
- Español de Argentina, natural, profesional y claro. Sin frases vacías ni exageraciones.
- Violeta solo para material propio de MC; las landings de clientes usan la marca del cliente.

## Evidence on Hand

- CV real: `public/cv.pdf`.
- Capturas reales: `public/projects/muv/*` y `public/projects/veterinaria/*`. En el Bloque 1 **no** se usan en las vistas representativas (decisión de Martina): se muestran espacios reservados.
- Proyectos mencionados para el futuro (MORGANA Peluquería, Bilancio, Núcleo Pilates, Graan Studio, ConS Pilates, Consultorios Callao): no asumir que están terminados, publicados ni autorizados.
- **No existen** testimonios, estadísticas, certificaciones ni resultados medidos. No inventarlos.

## Product Principles

1. Mostrar trabajo real antes que adjetivos.
2. Un mismo lenguaje visual para lo público y lo privado, con intensidad adaptada a la tarea.
3. Pedir presupuesto debe ser fácil para alguien que no sabe de tecnología.
4. Nada se publica ni se confirma sin que haya ocurrido de verdad (solicitudes guardadas, mensajes enviados).
5. Cada efecto visual tiene una función; si perjudica lectura o rendimiento, se reduce.

## Accessibility & Inclusion

- Contraste AA como mínimo en ambos temas, navegación por teclado completa, foco visible.
- `prefers-reduced-motion` respetado en todo el movimiento.
- Uso prolongado del área privada: textos de cuerpo de 15–16 px como mínimo y densidad cómoda.
