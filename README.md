# BoundaryLog Mobile App

A React Native and Expo mobile application for the BoundaryLog Tricycle Boundary Collection System.

## Features

- Operator and Driver login
- Role-based navigation and access
- Dashboard and profile
- Unit management
- Driver management
- Remittance management
- Search and filtering
- Remittance history

## Requirements

- Node.js and npm
- Expo Go
- PHP and MySQL (XAMPP recommended)

## Installation

1. Clone this repository.
2. Open the project folder in a terminal.
3. Install dependencies:

   npm install

4. Open `src/config.ts`.
5. Set the API URL to the address of your PHP API:

   `http://YOUR_PC_IP/boundarylog-mobile-api/api`

6. Start the application:

   npx expo start --tunnel

7. Scan the QR code using Expo Go.

## Backend API

The mobile application requires the separate PHP API.

Repository:
https://github.com/charlesbensonp/boundarylog-mobile-api

The API also requires the BoundaryLog MySQL database.

## Important Notes

- Replace `YOUR_PC_IP` with the IP address of the computer hosting the PHP API.
- For local hosting, the phone and computer must be connected to the same Wi-Fi.
- The mobile app cannot operate without the backend API and database.