# Comet Intake

A full-stack application for obesity care intake using Azure services.

## Architecture

- **Backend**: Node.js + Express + TypeScript + Prisma (PostgreSQL)
- **Frontend**: React + Vite + Tailwind CSS
- **AI**: Azure OpenAI (comet-intake GPT-4o)
- **Encryption**: Azure Key Vault (keys-for-comet)
- **Database**: Azure PostgreSQL Flexible Server (comet-server)
- **Hosting**: Azure App Service (comet)

## Prerequisites

- Node.js 18+ and npm
- Azure CLI (for authentication)
- Access to the following Azure resources:
  - Azure App Service: `comet`
  - Azure PostgreSQL Flexible Server: `comet-server`
  - Azure OpenAI: `comet-intake`
  - Azure Key Vault: `keys-for-comet`
  - Azure Virtual Network: `cometVnet`
  - Azure App Service Plan: `ASP-aibot-a4fb`

## Setup

### 1. Environment Configuration

Copy `.env` and update with your actual credentials:

```bash
# Replace <USERNAME>, <PASSWORD>, and <YOUR_OPENAI_KEY> with actual values
```

### 2. Backend Setup

```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

The server will run on `http://localhost:8080`.

### 3. Frontend Setup

```bash
cd web
npm install
npm run dev
```

The frontend will run on `http://localhost:5173`.

### 4. Local Database (Optional)

If you want to test locally with Docker:

```bash
docker compose up -d
```

Then update `.env` to use the local database:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/intake"
```

## Authentication

The application uses Azure Managed Identity for Key Vault access. Ensure:
- The App Service (`comet`) has Managed Identity enabled
- The Managed Identity has "Key Vault Crypto User" permissions on `keys-for-comet`

For local development, use Azure CLI authentication:
```bash
az login
```

## Features

- **Encrypted Storage**: All messages are encrypted using Azure Key Vault before storing in the database
- **Streaming Responses**: Real-time streaming of AI responses using Server-Sent Events (SSE)
- **Session Management**: Each chat session is tracked with a unique ID
- **Secure Database**: Uses SSL connection to Azure PostgreSQL

## Project Structure

```
comet-intake/
├── server/           # Backend application
│   ├── src/
│   │   ├── index.ts  # Express server
│   │   ├── db.ts     # Prisma client
│   │   ├── config.ts # Configuration
│   │   ├── routes/   # API routes
│   │   └── services/ # Business logic (LLM, crypto)
│   └── prisma/       # Database schema
├── web/              # Frontend application
│   └── src/
│       ├── App.tsx
│       ├── components/
│       └── lib/
└── .env              # Environment variables
```

## API Endpoints

- `POST /api/chat/sessions` - Create a new chat session
- `GET /api/chat/sessions/:sessionId/messages` - Get all messages for a session
- `POST /api/chat/sessions/:sessionId/messages` - Send a message and stream response (SSE)

## Troubleshooting

### Database Connection Issues

If you encounter errors like "Can't reach database server", check the following:

#### 1. Connection String Format

Your `DATABASE_URL` must include SSL parameters for Azure PostgreSQL:

```bash
DATABASE_URL="postgresql://username:password@comet-intake.postgres.database.azure.com:5432/database?sslmode=require"
```

**Important**: Azure PostgreSQL requires SSL connections. Make sure your connection string includes `?sslmode=require` or `?sslmode=prefer`.

#### 2. Firewall Rules

Azure PostgreSQL blocks all connections by default. You must add firewall rules to allow your IP address:

**Using Azure Portal:**
1. Go to your PostgreSQL server in Azure Portal
2. Navigate to "Networking" or "Connection security"
3. Add your current IP address to the firewall rules
4. For local development, you may need to add "Allow Azure services" temporarily

**Using Azure CLI:**
```bash
# Get your current IP
az postgres flexible-server firewall-rule create \
  --resource-group <your-resource-group> \
  --name comet-intake \
  --rule-name AllowMyIP \
  --start-ip-address <your-ip> \
  --end-ip-address <your-ip>
```

#### 3. Verify Database Server Status

Ensure your Azure PostgreSQL server is running:
```bash
az postgres flexible-server show \
  --resource-group <your-resource-group> \
  --name comet-intake
```

#### 4. Test Connection

Test your connection string directly:
```bash
psql "postgresql://username:password@comet-intake.postgres.database.azure.com:5432/database?sslmode=require"
```

#### 5. Common Error Messages

- **"Can't reach database server"**: Firewall rules or network connectivity issue
- **"SSL connection required"**: Add `?sslmode=require` to your connection string
- **"Authentication failed"**: Check username and password in connection string
- **"Database does not exist"**: Verify database name in connection string

## Deployment

The application is configured to deploy to Azure App Service (`comet`). Ensure all environment variables are set in the App Service configuration.

