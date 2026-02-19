# Dr. Foulad - Zenoti Integration

Integration system between WordPress forms (Contact Form 7) and Zenoti CRM for Dr. Foulad's medical practice.

## Objective

Automate the lead flow from the website to Zenoti CRM:

```
WordPress CF7 Form → Our Server → Zenoti API
                         ↓
                   1. Create/Find Guest
                   2. Create Opportunity [AUTO]
                   3. Add notes (medical history)
```

## Current Status: Working

The system is **fully implemented and tested** on the Zenoti Training Center (sandbox).

### Completed
- [x] Project setup (TypeScript, Fastify, Node.js)
- [x] Zenoti API client with all endpoints
- [x] WordPress → Zenoti field mapping
- [x] Webhook endpoint for WordPress forms
- [x] Guest creation
- [x] Opportunity creation with `[AUTO]` tag
- [x] Medical history notes attached to opportunities
- [x] Validation and error handling
- [x] Testing scripts
- [x] Tested on Training Center (sandbox)

### Pending
- [ ] WordPress access to configure webhook
- [ ] Deploy to production server
- [ ] Configure with Production Center ID

---

## Project Structure

```
zenoti-integration/
├── src/
│   ├── server.ts                 # Entry point
│   ├── app.ts                    # Fastify configuration
│   ├── config/
│   │   └── zenoti.config.ts      # Zenoti API configuration
│   ├── clients/
│   │   └── zenoti.client.ts      # HTTP client for Zenoti API
│   ├── services/
│   │   ├── guest.service.ts      # Find/create guests
│   │   ├── opportunity.service.ts # Create opportunities
│   │   └── foulad-webhook.service.ts # Flow orchestration
│   ├── controllers/
│   │   └── webhook.controller.ts # HTTP handlers
│   ├── routes/
│   │   └── webhook.router.ts     # Route definitions
│   ├── mappers/
│   │   └── foulad-form.mapper.ts # WordPress → Zenoti mapping
│   ├── types/
│   │   ├── zenoti.types.ts       # Zenoti API types
│   │   └── wordpress-form.types.ts # CF7 form types
│   └── scripts/                  # Testing scripts
│       ├── test-connection.ts
│       ├── list-centers.ts
│       ├── search-guest.ts
│       └── test-foulad-flow.ts
├── .env                          # Environment variables (do not commit)
├── .env.example                  # Variables template
├── package.json
├── tsconfig.json
└── README.md
```

## Requirements

- Node.js >= 20.0.0
- npm or yarn
- Zenoti API credentials

## Installation

```bash
# Clone repository
git clone git@github.com:Radical-Online/drfoulad-zenoti-integration.git
cd drfoulad-zenoti-integration

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with actual credentials
```

## Configuration (.env)

```bash
PORT=3001
NODE_ENV=development

# Zenoti API
ZENOTI_API_BASE_URL=https://api.zenoti.com/v1
ZENOTI_API_KEY=your-api-key
ZENOTI_APPLICATION_ID=your-application-id
ZENOTI_SECRET_CODE=your-secret-code

# Center ID
# Training Center (Sandbox): df2d0e84-3a4d-49b8-b169-863673205ba3
# Production (Beverly Hills): 29e09227-b4f2-4387-88c3-21c4dc9db303
ZENOTI_DEFAULT_CENTER_ID=df2d0e84-3a4d-49b8-b169-863673205ba3

# DRY_RUN mode - 'true' for safe mode (no writes), 'false' for production
ZENOTI_DRY_RUN=false

# Logging
LOG_LEVEL=info
```

## Running

### Development

```bash
npm run dev
```

Server starts at `http://localhost:3001`

### Production

```bash
npm run build
npm start
```

## Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Service info |
| GET | `/webhook/health` | Health check |
| GET | `/webhook/info` | Endpoint documentation |
| POST | `/webhook/foulad-form` | **Process Dr. Foulad's form** |
| POST | `/webhook/test` | Test (doesn't write to Zenoti) |

### POST /webhook/foulad-form

Main endpoint to receive WordPress data.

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

**Successful Response:**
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

## Testing Scripts

```bash
# Test Zenoti API connection
npm run test:connection

# List available centers
npm run test:centers

# Search guest by email
npm run test:guest -- --email=test@example.com

# Test complete flow (creates data in Zenoti)
npm run test:foulad
```

## WordPress Integration

### Option 1: CF7 to Webhook Plugin

1. Install "CF7 to Webhook" plugin in WordPress
2. Configure webhook URL: `https://YOUR-SERVER/webhook/foulad-form`
3. Method: POST
4. Content-Type: application/json

### Option 2: Code in functions.php

```php
add_action('wpcf7_mail_sent', function($contact_form) {
    $submission = WPCF7_Submission::get_instance();
    if ($submission) {
        $data = $submission->get_posted_data();
        wp_remote_post('https://YOUR-SERVER/webhook/foulad-form', [
            'headers' => ['Content-Type' => 'application/json'],
            'body' => json_encode($data),
            'timeout' => 30
        ]);
    }
});
```

## Form Fields

The system expects these fields from WordPress CF7:

| Field | Type | Required |
|-------|------|----------|
| `first-name` | string | Yes |
| `last-name` | string | Yes |
| `email` | string | Yes |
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

## Identifying Automatic Records

Records created by this system are identified by:

1. **Opportunity Title**: `[AUTO]` prefix
   - Example: `[AUTO] Website Consultation - Rhinoplasty`

2. **Identifier Note**: First note contains:
   ```
   [AUTO-CREATED]
   Source: Website Consultation Form
   Created: 2024-01-15T10:30:00.000Z
   Guest Email: john@example.com
   Guest New: Yes
   ```

## Zenoti Centers

| Center | ID | Usage |
|--------|-----|-----|
| Beverly Hills, CA | `29e09227-b4f2-4387-88c3-21c4dc9db303` | Production |
| Training Center | `df2d0e84-3a4d-49b8-b169-863673205ba3` | Sandbox/Testing |

## Security

- The system is **additive** - only creates records, doesn't modify or delete
- If guest already exists (by email), it reuses them
- `DRY_RUN=true` mode for testing without writing data
- Detailed logs for debugging

## Troubleshooting

### Error: "Invalid mobile number. The phone number must have 9 digits"
Zenoti requires 9-digit phone numbers. The mapper attempts to normalize the format.

### Error: "followup_date or disposition_id must be provided"
The system automatically generates a follow-up date 3 days in the future.

### Notes don't appear in Zenoti
The correct field is `notes` (plural), not `note`. Already fixed in the code.

## License

Private - Radical Online
