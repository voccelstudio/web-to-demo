# Demo Video Generator

Convierte cualquier URL en un video demo MP4 listo para WhatsApp, Instagram y TikTok.

**Stack:** Next.js en Vercel + Playwright/FFmpeg en GitHub Actions

---

## Setup (10 minutos)

### 1. Crear el repo en GitHub

```bash
git clone https://github.com/TU_USUARIO/demo-gen
cd demo-gen
git init && git add . && git commit -m "init"
git push origin main
```

### 2. Crear GitHub Personal Access Token

1. GitHub → Settings → Developer Settings → Personal Access Tokens → Fine-grained tokens
2. Permisos necesarios:
   - **Actions**: Read & Write
   - **Contents**: Read & Write (para crear Releases)
   - **Metadata**: Read
3. Copiá el token generado

### 3. Configurar secreto en GitHub Actions

GitHub repo → Settings → Secrets and variables → Actions → New repository secret:
- Name: `GITHUB_TOKEN` (ya existe como secret automático — no hace falta agregarlo)

> El `GITHUB_TOKEN` automático de Actions ya tiene permisos para crear releases en el mismo repo.

### 4. Deploy en Vercel

1. vercel.com → New Project → importar el repo
2. En **Environment Variables** agregar:

```
GITHUB_TOKEN    = ghp_xxxxxxxxxxxx   (tu Personal Access Token del paso 2)
GITHUB_REPO     = tu-usuario/demo-gen
```

3. Deploy ✓

### 5. Usar

Abrí tu URL de Vercel, ingresá cualquier URL y dale a **Generar video**.

El proceso tarda ~3-5 minutos (GitHub Actions corre Playwright + FFmpeg).
Los videos aparecen como descarga directa desde GitHub Releases.

---

## Estructura del proyecto

```
demo-gen/
├── .github/
│   └── workflows/
│       └── generate-demo.yml   ← Motor principal (Playwright + FFmpeg)
├── app/
│   ├── api/
│   │   ├── trigger/route.js    ← Dispara el workflow
│   │   └── status/route.js     ← Consulta el estado
│   ├── demo/page.jsx           ← UI principal
│   └── layout.jsx
├── scripts/
│   └── generate.js             ← Captura + encode (corre en GitHub Actions)
└── package.json
```

## Cómo funciona

```
Usuario ingresa URL
  → Vercel /api/trigger → GitHub Actions API (workflow_dispatch)
  → GitHub Actions runner:
      1. Instala Playwright + Chromium
      2. Abre la URL en modo headless
      3. Captura frames con scroll e interacción
      4. FFmpeg encode → 3 MP4s (WhatsApp, Instagram, TikTok)
      5. Crea GitHub Release con los videos
  → Vercel /api/status polling → retorna URLs de descarga
  → Usuario descarga directamente desde GitHub Releases
```

## Límites del plan gratuito

| Recurso | Límite gratuito |
|---|---|
| GitHub Actions | 2,000 min/mes |
| Vercel | 100GB bandwidth |
| GitHub Releases | Ilimitado (hasta 2GB por archivo) |

Cada generación consume ~3-5 minutos de Actions.
