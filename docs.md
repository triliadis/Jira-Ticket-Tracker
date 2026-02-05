# Jira Ticket Tracker - Setup Guide

## 1. Install & Build
Open your terminal in `c:\dev\jira ticket tracker` and run:

```bash
npm install
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
npm run build
```

This will create a `dist/` folder with the extension files.

## 2. Load into Chrome
1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode** (top right toggle).
3. Click **Load unpacked**.
4. Select the `dist` folder inside `c:\dev\jira ticket tracker`.