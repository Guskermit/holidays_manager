# Despliegue en Docker (NAS UGreen) y exposición a Internet

## 1. Preparar variables de entorno

Copia `.env.production.example` a `.env.production` en la raíz del proyecto y rellena tus valores reales:

```bash
cp .env.production.example .env.production
```

> **Importante sobre Next.js y Docker:** las variables `NEXT_PUBLIC_*` se incrustan en el bundle del navegador **durante `docker build`**. Si cambias `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` o `NEXT_PUBLIC_SITE_URL`, debes reconstruir la imagen (`--build`).

---

## 2. Arrancar en el NAS UGreen

### Opción A — Por SSH / terminal en el NAS

```bash
docker compose --env-file .env.production up -d --build
```

Comprueba que el contenedor está sano (`healthy`):

```bash
docker compose ps
curl http://localhost:3000/api/health
```

### Opción B — Desde la app Docker de UGOS Pro (Proyectos)

El gestor visual de proyectos de UGOS Pro lee por defecto un archivo llamado `.env` para interpolar `${...}` en `docker-compose.yml`. Si despliegas desde la interfaz gráfica:

1. Copia el contenido de `.env.production` también a `.env` (o crea un enlace simbólico `ln -s .env.production .env`).
2. Crea el proyecto en Docker → Proyectos apuntando a la carpeta del repositorio y pulsa **Implementar**.

---

## 3. Hacer la aplicación pública a Internet (de forma segura)

> **No abras el puerto `3000` directamente en el router hacia HTTP.** Los tokens de sesión de Supabase viajarían sin cifrar y expondrías el contenedor directamente.

### Método recomendado: Cloudflare Tunnel (sin abrir puertos en el router)

Ventajas: HTTPS automático, protege la IP de tu NAS, funciona aunque tengas CG-NAT y no requiere abrir puertos en el router.

1. En **Cloudflare Zero Trust → Networks → Tunnels**, crea un túnel y copia el token (`CLOUDFLARE_TUNNEL_TOKEN`).
2. Añade una ruta pública (**Public Hostname**) en el túnel apuntando al servicio interno de Docker:
   - **Domain / Subdomain:** `vacaciones.tudominio.com`
   - **Service Type:** `HTTP`
   - **URL:** `web:3000`
3. Pon `CLOUDFLARE_TUNNEL_TOKEN=...`, `NEXT_PUBLIC_SITE_URL=https://vacaciones.tudominio.com` y `BIND_HOST=127.0.0.1` en `.env.production`.
4. Arranca ambos contenedores:

```bash
docker compose --profile tunnel --env-file .env.production up -d --build
```

### Alternativa: Proxy inverso HTTPS en el NAS (UGOS Reverse Proxy / Caddy / Nginx Proxy Manager)

1. Configura tu dominio con DNS apuntando a la IP pública (o DDNS de UGreen) y abre únicamente el puerto `443` (HTTPS) en el router hacia el proxy inverso.
2. Haz que el proxy reenvíe el tráfico HTTPS de `https://vacaciones.tudominio.com` a `http://127.0.0.1:3000` pasando las cabeceras estándar (`Host`, `X-Forwarded-For`, `X-Forwarded-Proto`).
3. En `.env.production`, fija `BIND_HOST=127.0.0.1` y `NEXT_PUBLIC_SITE_URL=https://vacaciones.tudominio.com`.

---

## 4. Configurar URLs de redirección en Supabase (obligatorio)

Para que el registro, la confirmación de email y los enlaces de recuperación funcionen con tu dominio público:

1. Entra en **Supabase Dashboard → Authentication → URL Configuration**.
2. Configura:
   - **Site URL:** `https://vacaciones.tudominio.com`
   - **Redirect URLs:** añade `https://vacaciones.tudominio.com/**`
