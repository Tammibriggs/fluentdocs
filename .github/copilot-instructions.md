# Project general coding guidelines

# Introduction 
I am building an AI agent that connects to a user GitHub repository, detects code changes on each push event, identifies potentially outdated documentation, generates suggested updates with an LLM, and either auto creates a pull request or just suggests documentation updates allowing users review and apply changes in a dashboard editor. This system makes keeping docs in sync with code simpler for developers and teams.

## Naming Conventions
- Use PascalCase for component names, interfaces, and type aliases
- Use camelCase for variables, object fields, functions, and methods
- Use ALL_CAPS for constants

## API Response Guidelines
- For a successful API response that returns data, only return the data object (e.g., `res.status(code).json(data)`).
- For a successful API response that does not return any data, include a "message" field (e.g., `res.status(code).json({ message: "Success" })`).
- For a failed API response, always use a "message" field to specify the detailed error message which can be displayed to users on the frontend. Do not use any other field (such as "errors") to specify error messages.
- For validation errors, always use status code 422 and include a "message" field only for the error message.

## API Request Guidelines
- Use axios to send request not fetch

## Validation Guidelines
- Use yup for validation in all backend and frontend form logic

## Authentication Guidelines
- Use getServerSession for session retrieval in API routes and server-side logic. Do not use getSession on the server.

## Import Path Guidelines
- Use Next.js `@/` alias for imports instead of relative paths like `../../`.

## Utility Usage Guidelines
- Always use the shared Octokit App instance from `src/utils/octokitApp.ts` for GitHub App authentication and API requests. Do not initialize the App directly in API routes or other files.
