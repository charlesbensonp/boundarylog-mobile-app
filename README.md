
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
=======

# BoundaryLog Mobile App

A mobile application for the BoundaryLog Tricycle Boundary Collection System, built with React Native and Expo.


## Requirements

- Node.js and npm

- Expo Go
- PHP and MySQL (XAMPP recommended)
=======
- Expo Go on your phone
- PHP API and MySQL database


## Installation

1. Clone this repository.
2. Open the project folder in a terminal.
3. Install dependencies:

   npm install

4. Open `src/config.ts`.

5. Set the API URL to the address of your PHP API:

   `http://YOUR_PC_IP/boundarylog-mobile-api/api`

6. Start the application:
=======
5. Change `API_URL` to the address of your PHP API:

   http://YOUR_PC_IP/boundarylog-mobile-api/api

6. Start the app:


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
=======
## Backend

The mobile app requires the BoundaryLog PHP mobile API and its MySQL database.

Repository: https://github.com/charlesbensonp/boundarylog-mobile-api

## Important

- The phone and the computer hosting the local API must be connected to the same Wi-Fi.
- Replace `YOUR_PC_IP` with the hosting computer's actual IP address.
- The app cannot work without a running PHP API and configured database.

