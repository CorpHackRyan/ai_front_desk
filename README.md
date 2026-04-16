# AI Front Desk

AI Front Desk is the start of a product that helps small businesses create their own AI assistant without hiring an agency or building custom AI tooling from scratch. The goal is to guide a business through a simple onboarding flow, turn that information into structured assistant context, and eventually generate a working chat experience they can place on their website.

Right now, the app is focused on the first real building block: the business profile system. That profile becomes the source of truth for the assistant and later feeds the chat backend, prompt generation, widget behavior, and lead capture.

## Product Vision

The app is being built around a simple promise:

Small businesses should be able to create a useful AI front desk in minutes.

In the full product, a business will be able to:

- Enter their business information through guided onboarding
- Define services, hours, FAQ answers, and contact details
- Upload supporting documents that the assistant can reference
- Generate an assistant configured specifically for that business
- Embed a chat widget on their website
- Capture leads and hand off real opportunities to a human

## Current Stage

The current React app covers the "business profile" layer of that system. It gives us the core object we will use across the rest of the product.

Today, the app:

- Guides a business through a multi-step onboarding flow
- Stores the business profile as a structured source-of-truth object
- Previews the generated system prompt that can later be sent to an LLM
- Provides the React + Vite foundation for the rest of the product

## Current Business Profile Fields

- Business name
- Website URL
- Description
- Hours
- Contact info
- Services
- FAQ text
- Uploaded document references

## Tech Stack

- React 19
- Vite 5

## Run The App

Use the helper script if you want one command to get moving:

```bash
bash scripts/run.sh dev
```

Available commands:

- `bash scripts/run.sh install`
- `bash scripts/run.sh dev`
- `bash scripts/run.sh build`
- `bash scripts/run.sh preview`

The script installs dependencies before running the requested action, which makes it easier for someone new to the repo to get started.

## Manual Commands

If you prefer using npm directly:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## What This Turns Into

This repo is meant to grow into a flow like this:

`Business onboarding -> structured profile -> generated AI context -> chat endpoint -> embeddable widget -> lead capture`

That means the current profile object is not just form data. It is the contract the rest of the system will depend on.

## Project Structure

```text
.
├── scripts/
│   └── run.sh
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── styles.css
│   └── lib/
│       └── businessProfile.js
├── index.html
├── package.json
├── plan.md
└── scope.md
```

## Next Steps

- Persist business profiles to storage or a backend
- Split onboarding into separate routed screens
- Add a backend endpoint that loads a business profile and sends it to an LLM
- Build the embeddable website chat widget
- Add lead capture and internal business notifications
