# Nexline · VOID Streetwear

Tienda online de moda urbana, proyecto final del ciclo de **Desarrollo de Aplicaciones Web (DAW)**.

## Qué hace

- Catálogo de productos de streetwear.
- Registro e inicio de sesión con autenticación JWT y contraseñas con hash.
- Pagos con Stripe.
- Subida de imágenes con Multer.
- Envío de emails con Nodemailer.
- Backend con API REST y base de datos MongoDB Atlas.

## Tecnologías

**Frontend:** TypeScript · Vite · HTML · CSS

**Backend:** Node.js · Express · MongoDB Atlas con Mongoose · JWT · bcryptjs · Stripe · Multer · Nodemailer

## Estructura

```text
nexline.vercel/
├── frontend/   # Interfaz de la tienda (Vite + TypeScript)
├── backend/    # API REST (Express + MongoDB + Stripe)
└── Memoria_TFG_VOID_Streetwear.docx
```

## Ejecutar en local

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

El backend necesita sus variables de entorno (base de datos, JWT y Stripe) en un archivo `.env` que no se sube al repositorio.

## Autor

Lucas Fernández Iglesias ([@lukylu](https://github.com/lukylu)) · [Portfolio](https://lukylu.github.io)
