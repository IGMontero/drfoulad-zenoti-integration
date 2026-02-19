# Zenoti Integration - Setup Instructions

## Credenciales

Las credenciales de Zenoti API están en el archivo `.env` (no commitear a git).

Necesitas:
- `ZENOTI_API_KEY` - API Key generada en Zenoti Admin
- `ZENOTI_APPLICATION_ID` - Application ID
- `ZENOTI_SECRET_CODE` - Secret Code
- `ZENOTI_DEFAULT_CENTER_ID` - Center ID

## Centros Disponibles

| Centro | ID | Uso |
|--------|-----|-----|
| Beverly Hills, CA | `29e09227-b4f2-4387-88c3-21c4dc9db303` | Producción |
| Training Center | `df2d0e84-3a4d-49b8-b169-863673205ba3` | Sandbox/Testing |

## Configurar Permisos de API

Si la API Key devuelve 401 (Unauthorized), necesitas configurar **APIKEY Groups**:

1. Ir a Zenoti Admin portal
2. Navegar a: **Configuration > Integrations > Apps**
3. Encontrar la app
4. En la sección **APIKEY Groups**, agregar permisos:

| API Group | Permission Level |
|-----------|-----------------|
| Centers | Read |
| Guests | Read + Write |
| Opportunities | Read + Write |

## Verificar Conexión

```bash
# Probar conexión
npm run test:connection

# Listar centros disponibles
npm run test:centers

# Buscar guest por email
npm run test:guest -- --email=test@example.com

# Probar flujo completo
npm run test:foulad
```

## Documentación Zenoti

- https://docs.zenoti.com/docs/authentication
- https://docs.zenoti.com/docs/zenoti-api-groups-1
