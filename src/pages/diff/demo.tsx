// filepath: src/pages/diff/demo.tsx
import { FC, useState } from "react";
import DiffEditorLayout from "@/components/diff/DiffEditorLayout";
import { DocChangeData } from "@/components/diff/types";
import Head from "next/head";

// Mock data for demonstration
const DEMO_DOC_CHANGES: DocChangeData[] = [
  {
    id: "1",
    docPath: "docs/api.md",
    originalDoc: `# API Documentation

## Authentication

The API uses OAuth 2.0 for authentication. You must provide an access token in the Authorization header.

### Example Request

\`\`\`bash
curl -H "Authorization: Bearer YOUR_TOKEN" https://api.example.com/v1/users
\`\`\`

## Endpoints

### GET /users
Returns a list of all users.

### POST /users
Creates a new user.`,
    suggestedDoc: `# API Documentation

## Authentication

The API uses OAuth 2.0 for authentication. You must provide a valid access token in the Authorization header of every request.

### Getting an Access Token

Visit our [authentication guide](https://docs.example.com/auth) to learn how to obtain an access token.

### Example Request

\`\`\`bash
curl -H "Authorization: Bearer YOUR_TOKEN" https://api.example.com/v2/users
\`\`\`

## Endpoints

### Users Endpoint

#### GET /users
Returns a paginated list of all users with optional filtering.

**Query Parameters:**
- \`limit\` (number, default: 20)
- \`offset\` (number, default: 0)

#### POST /users
Creates a new user. Requires admin access.

**Request Body:**
- \`email\` (string, required)
- \`name\` (string, required)`,
    finalDoc: undefined,
    diffSummary:
      "Updated API documentation with better examples and authentication details. Added v2 endpoint reference.",
    status: "pending",
  },
  {
    id: "2",
    docPath: "docs/installation.md",
    originalDoc: `# Installation

## Prerequisites

- Node.js 14.0 or higher
- npm 6.0 or higher

## Steps

1. Clone the repository
2. Install dependencies with \`npm install\`
3. Create a .env file
4. Run \`npm start\``,
    suggestedDoc: `# Installation Guide

## System Requirements

- **Node.js:** 16.0 or higher (we recommend the LTS version)
- **npm:** 8.0 or higher
- **Git:** 2.0 or higher

## Installation Steps

### 1. Clone the Repository

\`\`\`bash
git clone https://github.com/example/project.git
cd project
\`\`\`

### 2. Install Dependencies

\`\`\`bash
npm install
\`\`\`

### 3. Configure Environment Variables

Copy the example environment file and update it with your settings:

\`\`\`bash
cp .env.example .env
\`\`\`

Edit \`.env\` and set your configuration:

\`\`\`
DATABASE_URL=postgresql://localhost/mydb
API_KEY=your_api_key_here
\`\`\`

### 4. Start the Application

\`\`\`bash
npm start
\`\`\`

The application will be available at \`http://localhost:3000\`.

## Troubleshooting

If you encounter any issues during installation, refer to our [troubleshooting guide](./TROUBLESHOOTING.md).`,
    finalDoc: undefined,
    diffSummary:
      "Enhanced installation guide with detailed prerequisites, step-by-step instructions, and troubleshooting section.",
    status: "pending",
  },
  {
    id: "3",
    docPath: "docs/configuration.md",
    originalDoc: `# Configuration

You can configure the application using environment variables.

Available variables:
- DATABASE_URL
- API_KEY
- PORT
- DEBUG`,
    suggestedDoc: `# Configuration Guide

The application uses environment variables for configuration. Create a \`.env\` file in the project root with the following variables:

## Required Variables

| Variable | Type | Description |
|----------|------|-------------|
| \`DATABASE_URL\` | string | PostgreSQL connection string |
| \`API_KEY\` | string | Your API key from the service provider |

## Optional Variables

| Variable | Type | Default | Description |
|----------|------|---------|-------------|
| \`PORT\` | number | 3000 | Server port |
| \`DEBUG\` | boolean | false | Enable debug logging |
| \`LOG_LEVEL\` | string | info | Logging level (debug, info, warn, error) |

## Example

\`\`\`env
DATABASE_URL=postgresql://user:pass@localhost:5432/mydb
API_KEY=sk_live_abc123xyz789
PORT=3000
DEBUG=false
LOG_LEVEL=info
\`\`\``,
    finalDoc: undefined,
    diffSummary:
      "Restructured configuration documentation with a table format for better clarity and added optional variables section.",
    status: "pending",
  },
  // {
  //   id: "4",
  //   docPath: "docs/subfolder/example.md",
  //   originalDoc: `# Example in Subfolder\n\nThis is a dummy doc inside a subfolder.\n\n- Item 1\n- Item 2`,
  //   suggestedDoc: `# Example in Subfolder (AI)\n\nThis is an AI-suggested update for the subfolder doc.\n\n- Item 1\n- Item 2\n- Item 3 (added by AI)`,
  //   finalDoc: undefined,
  //   diffSummary:
  //     "Added a new example doc in a subfolder with an extra item in the AI suggestion.",
  //   status: "pending",
  // },
  {
    id: "5",
    docPath: "docs/guides/getting-started.md",
    originalDoc: `# Getting Started

Welcome to the project! This guide will help you get up and running quickly.

## Prerequisites
- Node.js 16+
- npm 8+ or yarn
- Git

## Step 1: Clone the Repository
Clone the repository to your local machine:

\`\`\`bash
git clone https://github.com/example/project.git
cd project
\`\`\`

## Step 2: Install Dependencies
Install the required packages:

\`\`\`bash
npm install
# or
yarn install
\`\`\`

## Step 3: Configuration
Copy the example environment file and update it:

\`\`\`bash
cp .env.example .env
\`\`\`

Edit \`.env\` and set your configuration values.

## Step 4: Start the Application
Run the development server:

\`\`\`bash
npm run dev
\`\`\`

The app will be available at http://localhost:3000.

## Next Steps
- Read the [Configuration Guide](./configuration.md)
- Explore the [API Documentation](./api.md)
- Join our community on [Discord](https://discord.gg/example)
`,
    suggestedDoc: `# Getting Started

Welcome to the project! This guide will help you get up and running quickly.

## Prerequisites
- **Node.js:** 18.0 or higher (LTS recommended)
- **npm:** 9.0 or higher, or **Yarn** 1.22+
- **Git:** 2.30 or higher

## Step 1: Clone the Repository
Clone the repository from GitHub:

\`\`\`bash
git clone https://github.com/example/project.git
cd project
\`\`\`

## Step 2: Install Dependencies
Install the required packages:

\`\`\`bash
npm install
# or
yarn install
\`\`\`

## Step 3: Configuration
Copy the example environment file and update it with your settings:

\`\`\`bash
cp .env.example .env
\`\`\`

Edit \`.env\` and set the following variables:
- \`DATABASE_URL\` (required)
- \`API_KEY\` (required)
- \`PORT\` (optional, default: 3000)

## Step 4: Run Database Migrations
If your project uses a database, run migrations:

\`\`\`bash
npm run migrate
\`\`\`

## Start the Application
Start the development server:

\`\`\`bash
npm run dev
\`\`\`

Visit [http://localhost:3000](http://localhost:3000) to view the app.

## Additional Resources
- [Configuration Guide](./configuration.md)
- [API Reference](./api.md)
- [Troubleshooting](./TROUBLESHOOTING.md)
- [Join our Discord](https://discord.gg/example)
`,
    finalDoc: undefined,
    diffSummary: "Enhanced getting started guide with better structure.",
    status: "pending",
  },
  {
    id: "7",
    docPath: "docs/api/endpoints.md",
    originalDoc: `# API Endpoints\n\n## Users\n- GET /users\n- POST /users`,
    suggestedDoc: `# API Endpoints Reference\n\n## Users API\n- **GET /users** - List all users\n- **POST /users** - Create a new user\n- **GET /users/:id** - Get user by ID\n- **PUT /users/:id** - Update user\n- **DELETE /users/:id** - Delete user`,
    finalDoc: undefined,
    diffSummary: "Expanded API endpoints with full CRUD operations.",
    status: "pending",
  },
];

const DiffEditorDemo: FC = () => {
  const [docChanges, setDocChanges] =
    useState<DocChangeData[]>(DEMO_DOC_CHANGES);

  const handleUpdateDocChange = (id: string, data: Partial<DocChangeData>) => {
    setDocChanges((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, ...data } : doc))
    );
  };

  const handleCreatePullRequest = async (docIds: string[]) => {
    console.log("Creating PR with docs:", docIds);
    // In a real scenario, this would call the actual API
    // For demo, we just show a success message
    await new Promise((resolve) => setTimeout(resolve, 1500));
    alert(`PR created with ${docIds.length} documentation file(s)!`);
  };

  return (
    <>
      <Head>
        <title>Diff Editor</title>
      </Head>
      <DiffEditorLayout
        docChanges={docChanges}
        onUpdateDocChange={handleUpdateDocChange}
        onCreatePullRequest={handleCreatePullRequest}
      />
    </>
  );
};

export default DiffEditorDemo;
