# Car Insurance Helper Bot

A Telegram bot that automates car insurance purchase through document processing and AI.

## Description

The bot collects user documents (passport and vehicle registration), extracts data via OCR, verifies information, and generates insurance policies as PDF.

## Features

* Automatic passport data extraction (Mindee OCR)
* AI-powered user communication (Open AI)
* Step-by-step data verification
* PDF policy generation
* Intelligent error handling

## Tech Stack

* Node.js, Telegraf
* Mindee API, Groq SDK
* PDFKit, Axios

## Installation

```bash
# Clone repository
git clone <url>
cd car-insurance-helper

# Install dependencies
npm install

# Configure .env
TELEGRAM_BOT_TOKEN=your_token
MINDEE_V2_API_KEY=your_key
PASSPORT_MODEL_ID=your_model_id
GROQ_API_KEY=your_key

# Run
npm run dev  # development
npm start    # production
```

## Getting API Keys

* **Telegram**: [@BotFather](https://t.me/botfather) → `/newbot`
* **Mindee**: [mindee.com](https://mindee.com) → Dashboard → API Keys
* **Groq**: [groq.com](https://groq.com) → Account Settings → API Keys

## Workflow

1. **Start** (`/start`) → welcome message, request passport
2. **Passport** → upload photo → OCR → request vehicle document
3. **Vehicle Doc** → process → display data
4. **Verification** → confirm data (Yes/No)
5. **Pricing** → offer $100 → confirmation
6. **Policy** → generate PDF → send document

## Example Interaction

```
User: /start

Bot: Hello! I'll help you get insurance in 4 steps:
     1. Collect documents
     2. Verify data
     3. Provide quote
     4. Issue policy
     Send your passport photo.

User: [passport photo]

Bot: Passport received! Now send vehicle document.

User: [vehicle photo]

Bot: Extracting data...
     
     Information:
     Name: John Smith
     Date of Birth: 1985-03-15
     Passport: AB1234567
     Vehicle: Toyota Camry 2020
     VIN: WBAPH5C51BFY12345
     
     Is this correct? (Yes/No)

User: Yes

Bot: Great! Price: $100. Agree? (Yes/No)

User: Yes

Bot: Processing policy...
     [PDF document]
     
     Congratulations! Policy issued!
     Number: POL-1734567890123
     Amount: $100
```

## Project Structure

```
car-insurance-helper/
├── index.js              # Main bot file
├── utils/
│   ├── groq.js          # AI handlers
│   ├── mindee.js        # OCR processing
│   ├── pdfkit.js        # PDF generation
│   └── telegram.js      # Telegram helpers
└── temp/                # Temporary files
```

## Author

**Ivan Nesterenko**  
ivannest42@gmail.com
