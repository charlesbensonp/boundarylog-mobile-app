# Student Profiling App

A React Native (Expo) app where a student logs in and sees their own profile. The app talks to a PHP API, and the PHP API uses **mysqli** to read a MySQL database in XAMPP.

```
Expo app (phone)  --fetch-->  PHP API (XAMPP htdocs)  --mysqli-->  MySQL database
```

The app **cannot** connect to MySQL directly. It always goes through the PHP files.

---

## Two separate projects

This system is made of **two separate projects** in two different places on your PC:

| Project | Where it goes | Repo |
|---|---|---|
| **PHP API** (login, database) | Inside `C:\xampp\htdocs\`, because Apache only runs PHP from there | [adet-final-project-api](https://github.com/gebeOCC/adet-final-project-api) |
| **Expo app** (this repo) | Anywhere else on your PC. It runs with `npx expo start` | [adet-final-project-template](https://github.com/gebeOCC/adet-final-project-template) |

**The only link between the two is `API_URL` in `src/config.ts`.** It tells the app where the PHP API is.

Everything about PHP and the database (the files, the endpoints, the tables, and how to use your own database) is explained in the **[API README](https://github.com/gebeOCC/adet-final-project-api#readme)**. This README is about the app.

### This app's folders

```
Adet Final Project Template\
├── src\
│   ├── config.ts                ← API_URL: the address of the PHP API
│   └── app\                     ← every file here is a screen
│       ├── _layout.tsx          ← main navigator (Stack)
│       ├── index.tsx            ← Login screen (first screen)
│       └── (tabs)\              ← screens with the bottom tab bar
│           ├── _layout.tsx      ← the tab bar + login guard (no token → back to login)
│           ├── profile.tsx      ← Profile tab + Logout button
│           ├── tab-one.tsx      ← empty tab (put your own content here)
│           └── tab-two.tsx      ← empty tab (put your own content here)
├── assets\                      ← app icon and splash images
└── package.json                 ← list of installed packages
```

### Things to know about `src/app`

- **Every file is a screen**, and the file name is its address. `profile.tsx` is `/profile`.
- **`_layout.tsx` is not a screen.** It decides how the screens in that folder are shown (stack, tabs, and so on).
- **A folder in parentheses, like `(tabs)`, is a group.** It holds screens that share a layout, but its name is **not** part of the address. `(tabs)/profile.tsx` is `/profile`.
- **All tabs are protected.** `(tabs)/_layout.tsx` checks for a saved login token first. Without one, it sends the user back to the login screen. Any tab you add to `(tabs)/` is protected automatically, so you don't need to check the login in every screen.

  This only checks that the phone **has** a token. The server decides if it's still valid: when an API call answers **401**, remove the token and go back to login, like `profile.tsx` does.

---

## Setup

### 1. Set up the PHP API first

Follow the **[API setup](https://github.com/gebeOCC/adet-final-project-api#setup)**: start XAMPP, clone the API into `htdocs`, and import the sample database. In short:

```powershell
git clone https://github.com/gebeOCC/adet-final-project-api.git "C:\xampp\htdocs\Student profiling"
```

Then import `student_profiling.sql` in phpMyAdmin. It gives you 5 sample students. **All of them use the password `password123`:**

| Username | Name |
|---|---|
| `juan` | Juan Dela Cruz |
| `maria` | Maria Santos |
| `angela` | Angela Reyes |
| `mark` | Mark Villanueva |
| `kristine` | Kristine Bautista |

You can log in with the username **or** the email (for example `juan@example.com`).

### 2. Set your PC's IP address in the app

Open `src/config.ts`:

```ts
export const API_URL = "http://192.168.10.60/Student%20profiling/api";
```

Change `192.168.10.60` to **your** PC's IP address:

1. Open PowerShell and run `ipconfig`.
2. Find **IPv4 Address** under your **Wi-Fi** adapter (for example `192.168.1.15`).

| Where you run the app | `API_URL` |
|---|---|
| Real phone with Expo Go | `http://<your-pc-ip>/Student%20profiling/api` |
| Android emulator | `http://10.0.2.2/Student%20profiling/api` |

> ⚠️ Don't use `localhost` for a phone. On a phone, `localhost` means the phone itself, not your PC.

`%20` is how a space is written in a web address. It's there because the folder name is `Student profiling`.

### 3. Run the app

```powershell
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone. Your phone and PC must be on the **same Wi-Fi**.

---

## How login works in the app

1. **Login screen (`index.tsx`)** sends the username and password to `mobile_login.php`.
2. If the password is right, the API sends back a **token** (a long secret code). The app saves it with `AsyncStorage` and opens the Profile tab.
3. **Profile (`profile.tsx`)** sends the token to `me.php`, which answers with **who is logged in**.
4. **Logout** calls `logout.php` (which deletes the token on the server), removes the saved token, and goes back to the login screen.

When the app opens again, it already has a saved token, so it skips the login screen.

(How the API checks the token is explained in the [API README](https://github.com/gebeOCC/adet-final-project-api#how-the-token-works).)

### Save the token after login

From `src/app/index.tsx`:

```tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/config";

const response = await fetch(`${API_URL}/mobile_login.php`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: username, password: password }),
});
const data = await response.json();

if (data.success) {
  await AsyncStorage.setItem("token", data.token);   // remember it
  router.replace("/profile");
} else {
  setError(data.message);                             // e.g. "Invalid username or password"
}
```

### Send the token from any screen

Every request that needs to know **who** is logged in sends the token in the `Authorization` header. This is the pattern `profile.tsx` uses:

```tsx
const token = await AsyncStorage.getItem("token");

const response = await fetch(`${API_URL}/me.php`, {
  headers: { Authorization: `Bearer ${token}` },
});

// 401 = token expired or logged out on the server: go back to login
if (response.status === 401) {
  await AsyncStorage.removeItem("token");
  router.replace("/");
  return;
}

const data = await response.json();
if (data.success) {
  console.log("Logged in as", data.profile.first_name);
} else {
  // Any other error (database down, wrong query...): show it, stay logged in
  setError(data.message);
}
```

Only log the user out on **401**. Other errors (like *"Database connection failed"*) are server problems, so show the message instead.

---

## Using your own database

When you switch the API to your own database (see the [API README](https://github.com/gebeOCC/adet-final-project-api#using-your-own-database) for the PHP and SQL steps), the app needs one change:

**Show your own columns in `src/app/(tabs)/profile.tsx`.**

1. Update the `type Student = { ... }` list at the top of the file to match the columns `me.php` sends back.
2. Change the fields shown on screen. For example, if your column is `fname`, change `student.first_name` to `student.fname`.

The login screen doesn't need any change, because `mobile_login.php` only sends back a token.

---

## Making your own screens

### Add a new tab

1. Create a file in `src/app/(tabs)/`, for example `grades.tsx`.
2. Add it to the tab bar in `src/app/(tabs)/_layout.tsx`:

```tsx
<Tabs.Screen
  name="grades"
  options={{
    title: "Grades",
    tabBarIcon: ({ focused, size }) => (
      <Ionicons name="school" size={size} color={focused ? ACTIVE : INACTIVE} />
    ),
  }}
/>
```

Icon names: https://icons.expo.fyi (choose **Ionicons**).

The new tab is protected by the login guard automatically. To load the logged-in user's data in it, use the pattern from [Send the token from any screen](#send-the-token-from-any-screen) with your own PHP endpoint (see [Making your own endpoint](https://github.com/gebeOCC/adet-final-project-api#making-your-own-endpoint-for-logged-in-users) in the API README).

### A register screen

The API has `mobile_register.php` for creating accounts. Calling it from a screen:

```tsx
const response = await fetch(`${API_URL}/mobile_register.php`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: username, email: email, password: password }),
});
const data = await response.json();

if (data.success) {
  router.replace("/");          // back to the login screen
} else {
  setError(data.message);       // e.g. "Username or email is already taken"
}
```

A register screen must be reachable **without** logging in, so put it next to `index.tsx` (for example `src/app/register.tsx`), **not** inside `(tabs)/`.

A new account has a login but no profile row yet, so its Profile tab shows "No profile yet".

---

## Building an APK

Android blocks plain `http://` addresses in installed apps (APKs) by default, and our XAMPP API uses `http://`. Expo Go allows it, so login works while you develop. But in an APK it would fail with "Cannot connect to the server".

This project already allows it in `app.json`:

```json
[
  "expo-build-properties",
  {
    "android": {
      "usesCleartextTraffic": true
    }
  }
]
```

Keep this when you build your APK. Also remember:
- The APK uses the `API_URL` it was **built** with, so set the right IP in `src/config.ts` **before** building.
- The PC running XAMPP must be on, and on the same Wi-Fi as the phone.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot connect to the server" | Is Apache running? Is the IP in `src/config.ts` correct? Are your phone and PC on the same Wi-Fi? Try opening the `me.php` link in your **phone's** browser. |
| Works on PC but not on phone | Windows Firewall may be blocking Apache. Allow **Apache HTTP Server** in Windows Defender Firewall for **Private networks**. |
| Works in Expo Go but not in the APK | Keep `usesCleartextTraffic` in `app.json`, and check the IP in `src/config.ts` before building. See [Building an APK](#building-an-apk). |
| Profile says "Something went wrong" | The message comes from the API (e.g. *"Database connection failed"* or *"Query failed in ..."*). Fix it on the PHP side. See the [API troubleshooting](https://github.com/gebeOCC/adet-final-project-api#troubleshooting). |
| Profile says "No profile yet" | The account has a login but no row in your profile table. Add one for that user's id. |
| "Invalid username or password" | Check the password. With your own database, passwords must be hashed. See the [API README](https://github.com/gebeOCC/adet-final-project-api#step-5-make-sure-passwords-are-hashed). |
| Logged in, then sent back to login | Your token was deleted or expired. Log in again. |
| Changes in code don't show | Stop the server and run `npx expo start --clear`. |

For other API or database errors, see the [API troubleshooting](https://github.com/gebeOCC/adet-final-project-api#troubleshooting).
