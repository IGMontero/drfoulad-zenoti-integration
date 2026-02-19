# Dr. Foulad - Zenoti Integration

Sistema de integración entre formularios de WordPress (Contact Form 7) y Zenoti CRM para la práctica médica de Dr. Foulad.

## Objetivo

Automatizar el flujo de leads desde el sitio web hacia Zenoti CRM:

```
WordPress CF7 Form → Nuestro Server → Zenoti API
                         ↓
                   1. Crear/Buscar Guest
                   2. Crear Opportunity [AUTO]
                   3. Agregar notas (historial médico)
```

## Estado Actual: Funcionando

El sistema está **completamente implementado y testeado** en el Training Center (sandbox) de Zenoti.

### Completado
- [x] Proyecto setup (TypeScript, Fastify, Node.js)
- [x] Cliente Zenoti API con todos los endpoints
- [x] Mapeo de campos WordPress → Zenoti
- [x] Endpoint webhook para formularios WordPress
- [x] Creación de Guests
- [x] Creación de Opportunities con tag `[AUTO]`
- [x] Agregado de notas con historial médico
- [x] Validación y manejo de errores
- [x] Scripts de testing
- [x] Testeado en Training Center (sandbox)

### Pendiente
- [ ] Acceso a WordPress para configurar webhook
- [ ] Deploy a servidor de producción
- [ ] Configurar con Center ID de producción

---

## Estructura del Proyecto

```
zenoti-integration/
├── src/
│   ├── server.ts                 # Entry point
│   ├── app.ts                    # Configuración Fastify
│   ├── config/
│   │   └── zenoti.config.ts      # Configuración API Zenoti
│   ├── clients/
│   │   └── zenoti.client.ts      # Cliente HTTP para Zenoti API
│   ├── services/
│   │   ├── guest.service.ts      # Buscar/crear guests
│   │   ├── opportunity.service.ts # Crear opportunities
│   │   └── foulad-webhook.service.ts # Orquestación del flujo
│   ├── controllers/
│   │   └── webhook.controller.ts # Handlers HTTP
│   ├── routes/
│   │   └── webhook.router.ts     # Definición de rutas
│   ├── mappers/
│   │   └── foulad-form.mapper.ts # Mapeo WordPress → Zenoti
│   ├── types/
│   │   ├── zenoti.types.ts       # Tipos de Zenoti API
│   │   └── wordpress-form.types.ts # Tipos del form CF7
│   └── scripts/                  # Scripts de testing
│       ├── test-connection.ts
│       ├── list-centers.ts
│       ├── search-guest.ts
│       └── test-foulad-flow.ts
├── .env                          # Variables de entorno (no commitear)
├── .env.example                  # Ejemplo de variables
├── package.json
├── tsconfig.json
└── README.md
```

## Requisitos

- Node.js >= 20.0.0
- npm o yarn
- Credenciales de Zenoti API

## Instalación

```bash
# Clonar repositorio
git clone git@github.com:Radical-Online/drfoulad-zenoti-integration.git
cd drfoulad-zenoti-integration

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con las credenciales reales
```

## Configuración (.env)

```bash
PORT=3001
NODE_ENV=development

# Zenoti API
ZENOTI_API_BASE_URL=https://api.zenoti.com/v1
ZENOTI_API_KEY=tu-api-key
ZENOTI_APPLICATION_ID=tu-application-id
ZENOTI_SECRET_CODE=tu-secret-code

# Center ID
# Training Center (Sandbox): df2d0e84-3a4d-49b8-b169-863673205ba3
# Production (Beverly Hills): 29e09227-b4f2-4387-88c3-21c4dc9db303
ZENOTI_DEFAULT_CENTER_ID=df2d0e84-3a4d-49b8-b169-863673205ba3

# DRY_RUN mode - 'true' para modo seguro (no escribe), 'false' para producción
ZENOTI_DRY_RUN=false

# Logging
LOG_LEVEL=info
```

## Ejecutar

### Desarrollo

```bash
npm run dev
```

El servidor inicia en `http://localhost:3001`

### Producción

```bash
npm run build
npm start
```

## Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/` | Info del servicio |
| GET | `/webhook/health` | Health check |
| GET | `/webhook/info` | Documentación de endpoints |
| POST | `/webhook/foulad-form` | **Procesa formulario de Dr. Foulad** |
| POST | `/webhook/test` | Test (no escribe a Zenoti) |

### POST /webhook/foulad-form

Endpoint principal para recibir datos de WordPress.

**Request:**
```bash
curl -X POST "http://localhost:3001/webhook/foulad-form" \
  -H "Content-Type: application/json" \
  -d '{
    "first-name": "John",
    "last-name": "Doe",
    "email": "john@example.com",
    "phone": "555123456",
    "procedures": ["Rhinoplasty", "Chin Implant"],
    "consent": "I agree"
  }'
```

**Response exitoso:**
```json
{
  "success": true,
  "data": {
    "guest_id": "xxx-xxx-xxx",
    "guest_is_new": true,
    "guest_email": "john@example.com",
    "opportunity_id": "yyy-yyy-yyy",
    "opportunity_title": "[AUTO] Website Consultation - Rhinoplasty, Chin Implant",
    "note_added": true,
    "dry_run": false
  },
  "meta": {
    "processing_time_ms": 2500
  }
}
```

## Scripts de Testing

```bash
# Probar conexión con Zenoti API
npm run test:connection

# Listar centros disponibles
npm run test:centers

# Buscar guest por email
npm run test:guest -- --email=test@example.com

# Probar flujo completo (crea datos en Zenoti)
npm run test:foulad
```

## Integración con WordPress

### Opción 1: Plugin CF7 to Webhook

1. Instalar plugin "CF7 to Webhook" en WordPress
2. Configurar webhook URL: `https://TU-SERVIDOR/webhook/foulad-form`
3. Método: POST
4. Content-Type: application/json

### Opción 2: Código en functions.php

```php
add_action('wpcf7_mail_sent', function($contact_form) {
    $submission = WPCF7_Submission::get_instance();
    if ($submission) {
        $data = $submission->get_posted_data();
        wp_remote_post('https://TU-SERVIDOR/webhook/foulad-form', [
            'headers' => ['Content-Type' => 'application/json'],
            'body' => json_encode($data),
            'timeout' => 30
        ]);
    }
});
```

## Campos del Formulario

El sistema espera estos campos de WordPress CF7:

| Campo | Tipo | Requerido |
|-------|------|-----------|
| `first-name` | string | Si |
| `last-name` | string | Si |
| `email` | string | Si |
| `phone` | string | |
| `dob` | string (MM/DD/YYYY) | |
| `sex` | "Male" / "Female" | |
| `address` | string | |
| `city` | string | |
| `state` | string | |
| `zip` | string | |
| `procedures` | string[] | |
| `height` | string | |
| `weight` | string | |
| `medications` | string | |
| `allergies` | string | |
| `medical-conditions` | string | |
| `smoking` | "Yes" / "No" | |
| `surgery-timeline` | string | |
| `consent` | string | |

## Identificación de Registros Automáticos

Los registros creados por este sistema se identifican por:

1. **Título de Opportunity**: Prefijo `[AUTO]`
   - Ejemplo: `[AUTO] Website Consultation - Rhinoplasty`

2. **Nota identificadora**: Primera nota contiene:
   ```
   [AUTO-CREATED]
   Source: Website Consultation Form
   Created: 2024-01-15T10:30:00.000Z
   Guest Email: john@example.com
   Guest New: Yes
   ```

## Centros de Zenoti

| Centro | ID | Uso |
|--------|-----|-----|
| Beverly Hills, CA | `29e09227-b4f2-4387-88c3-21c4dc9db303` | Producción |
| Training Center | `df2d0e84-3a4d-49b8-b169-863673205ba3` | Sandbox/Testing |

## Seguridad

- El sistema es **aditivo** - solo crea registros, no modifica ni elimina
- Si el guest ya existe (por email), lo reutiliza
- Modo `DRY_RUN=true` para testing sin escribir datos
- Logs detallados para debugging

## Troubleshooting

### Error: "Invalid mobile number. The phone number must have 9 digits"
Zenoti requiere números de teléfono de 9 dígitos. El mapper intenta normalizar el formato.

### Error: "followup_date or disposition_id must be provided"
El sistema automáticamente genera una fecha de seguimiento 3 días en el futuro.

### Las notas no aparecen en Zenoti
El campo correcto es `notes` (plural), no `note`. Ya está corregido en el código.

## Licencia

Privado - Radical Online
