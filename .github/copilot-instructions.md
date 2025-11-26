# Project general coding guidelines

## Naming Conventions
- Use PascalCase for component names, interfaces, and type aliases
- Use camelCase for variables, object fields, functions, and methods
- Use ALL_CAPS for constants

## API Response Guidelines
- For a successful API response, always use a "message" field and a "data" field (optional), plus any other relevant fields.
- For a failed API response, always use a "message" field and any other relevant fields, but do not use "error".
- For validation errors, always use status code 422 and include a "message" and an "errors" array.

## API Request Guidelines
- Use axios to send request not fetch

## Validation Guidelines
- Use yup for validation in all backend and frontend form logic

## Authentication Guidelines
- Use getServerSession for session retrieval in API routes and server-side logic. Do not use getSession on the server.

## Import Path Guidelines
- Use Next.js `@/` alias for imports instead of relative paths like `../../`.