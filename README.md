
# BoundaryLog Mobile App

A mobile application for the BoundaryLog Tricycle Boundary Collection System, built with React Native and Expo.

## Requirements

- Node.js and npm
- Expo Go on your phone
- PHP API and MySQL database

## Installation

1. Clone this repository.
2. Open the project folder in a terminal.
3. Install dependencies:

   npm install

4. Open `src/config.ts`.
5. Change `API_URL` to the address of your PHP API:

   http://YOUR_PC_IP/boundarylog-mobile-api/api

6. Start the app:

   npx expo start --tunnel

7. Scan the QR code using Expo Go.

## Backend

The mobile app requires the BoundaryLog PHP mobile API and its MySQL database.

Repository: https://github.com/charlesbensonp/boundarylog-mobile-api

## Important

- The phone and the computer hosting the local API must be connected to the same Wi-Fi.
- Replace `YOUR_PC_IP` with the hosting computer's actual IP address.
- The app cannot work without a running PHP API and configured database.
