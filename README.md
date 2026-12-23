Internet Reseller Manager

An offline-first application for managing internet resellers, customer shops, deliveries, collections, and financial accounts.

Overview

Internet Reseller Manager is designed to simplify the daily operations of internet service resellers.

The application provides tools to manage reseller shops, organize categories, record internet card deliveries, track payments and collections, and monitor account balances and financial statements.

It is designed to work offline, keeping business data available locally without requiring a continuous internet connection.

Features

- Dashboard: View key business indicators and recent activities.
- Reseller Management: Manage shops and reseller information.
- Categories: Organize resellers into categories.
- Deliveries: Record and track internet card deliveries.
- Payments & Collections: Record payments and monitor collected amounts.
- Accounts: Track balances, debits, credits, and account statements.
- Opening Balances: Set initial balances for reseller accounts.
- Reports: Review business and financial information.
- Backup & Restore: Export and restore application data.
- Offline-first: Work with locally stored data without continuous internet access.

Technology Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Capacitor 9
- SQLite
- SQLite Web ("sql.js")
- Native SQLite for Android

Development Environment

The project can be developed using Node.js and npm.

Requirements

- Node.js
- npm
- Git

Installation

Clone the repository:

git clone https://github.com/BakrMuqbil/internet-reseller-manager.git
cd internet-reseller-manager

Install dependencies:

npm install

Start the development server:

npm run dev

Open:

http://localhost:3000

Available Scripts

Command| Description
"npm run dev"| Start the development server
"npm run build"| Build the production application
"npm run lint"| Run ESLint checks

Android Application

The project uses Capacitor to package the application for Android.

The web application is configured for static export:

output: "export"

The exported web files are generated in the "out/" directory.

Capacitor uses this directory as its web assets source:

webDir: "out"

Android Build

The Android project is maintained in the "android/" directory.

The APK build process is intended to run through GitHub Actions, using:

1. Node.js
2. Java and Android SDK
3. npm dependency installation
4. Next.js static build
5. Capacitor synchronization
6. Gradle Android build
7. APK artifact upload

The final Android application runs locally through Capacitor and does not require a Next.js server on the device.

Data Storage

The application uses SQLite-based local storage.

The architecture supports browser-based SQLite and native SQLite on Android.

Backup and restore functionality helps users preserve and transfer their data.

Project Structure

internet-reseller-manager/
├── android/
├── public/
├── src/
│   ├── app/
│   ├── components/
│   └── lib/
├── capacitor.config.ts
├── next.config.ts
├── package.json
└── README.md

Project Status

The core management modules have been implemented, including reseller management, categories, deliveries, payments, accounts, settings, and backup and restore.

The project is currently being prepared for automated Android APK builds through GitHub Actions.

Repository

GitHub:

https://github.com/BakrMuqbil/internet-reseller-manager

---

Internet Reseller Manager
Offline-first management for internet reseller businesses.