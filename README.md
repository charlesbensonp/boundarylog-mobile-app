# Student Profiling App

A React Native (Expo) app where a student logs in and sees their own profile. The app talks to a PHP API, and the PHP API uses **mysqli** to read a MySQL database in XAMPP.

```
Expo app (phone)  --fetch-->  PHP API (XAMPP htdocs)  --mysqli-->  MySQL database
```

The app **cannot** connect to MySQL directly. It always goes through the PHP files.

---

## Two separate folders

This system is made of **two separate projects** in two different places on your PC.

### 1. PHP API, inside XAMPP's `htdocs`

Repo: **https://github.com/gebeOCC/adet-final-project-api**

```
C:\xampp\htdocs\Student profiling\
├── student_profiling.sql    ← creates the database, tables and 5 sample students
└── api\
    ├── db.php               ← database connection + shared helper functions
    ├── mobile_login.php     ← login for the mobile app: checks password, gives back a token
    ├── mobile_register.php  ← creates a new account (hashes the password)
    ├── me.php               ← "who is logged in?" (needs the token)
    ├── logout.php           ← deletes the token of this device
    └── .htaccess            ← lets PHP read the token header
```

It **must** be inside `htdocs`, because Apache only runs PHP files from there. Its address is `http://<your-pc-ip>/Student%20profiling/api/`.

### 2. Expo app, anywhere on your PC (this folder)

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

It does **not** go in `htdocs`. It runs with `npx expo start`.

**The only link between the two is `API_URL` in `src/config.ts`.** It tells the app where the PHP API is.

### Things to know about `src/app`

- **Every file is a screen**, and the file name is its address. `profile.tsx` is `/profile`.
- **`_layout.tsx` is not a screen.** It decides how the screens in that folder are shown (stack, tabs, and so on).
- **A folder in parentheses, like `(tabs)`, is a group.** It holds screens that share a layout, but its name is **not** part of the address. `(tabs)/profile.tsx` is `/profile`.
- **All tabs are protected.** `(tabs)/_layout.tsx` checks for a saved login token first. Without one, it sends the user back to the login screen. Any tab you add to `(tabs)/` is protected automatically, so you don't need to check the login in every screen.

  This only checks that the phone **has** a token. The server decides if it's still valid: when an API call answers **401**, remove the token and go back to login, like `profile.tsx` does.

---

## Setup

### 1. Start XAMPP

Open the XAMPP Control Panel and start **Apache** and **MySQL**.

### 2. Put the PHP API in `htdocs`

Clone the API repo into XAMPP's `htdocs`:

```powershell
git clone https://github.com/gebeOCC/adet-final-project-api.git "C:\xampp\htdocs\Student profiling"
```

(No git? On the [API repo](https://github.com/gebeOCC/adet-final-project-api) page, click **Code → Download ZIP**, extract it, and rename the folder to `Student profiling` inside `C:\xampp\htdocs\`.)

To check it, open http://localhost/Student%20profiling/api/me.php in your browser. You should see:

```json
{"success":false,"message":"Not logged in"}
```

That means the API works. You're just not logged in from a browser.

### 3. Create the database

1. Open http://localhost/phpmyadmin
2. Click the **SQL** tab.
3. Paste the SQL from [The sample database](#the-sample-database) below (the tables **and** the sample students) and click **Go**. (Or use **Import** with `student_profiling.sql`.)

This gives you 5 sample students to log in with. They're listed in [Sample students](#sample-students).

> Already have your own project database? You can skip the sample and follow [Using your own database](#using-your-own-database) instead.

### 4. Set your PC's IP address in the app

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

### 5. Run the app

```powershell
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone. Your phone and PC must be on the **same Wi-Fi**.

---

## The sample database

> 💡 **This is only an example**, so you can try the app right away. For your own project you'll use **your own database**. See [Using your own database](#using-your-own-database) for what to change.

```sql
CREATE DATABASE IF NOT EXISTS student_profiling;
USE student_profiling;

-- Login info
CREATE TABLE users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50)  NOT NULL UNIQUE,
  email       VARCHAR(100) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,          -- password_hash() result, never plain text
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Profile info (one per user)
CREATE TABLE students (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL UNIQUE,
  student_no       VARCHAR(20) NOT NULL UNIQUE,
  first_name       VARCHAR(50) NOT NULL,
  middle_name      VARCHAR(50) NULL,
  last_name        VARCHAR(50) NOT NULL,
  sex              ENUM('Male','Female') NOT NULL,
  birthdate        DATE NOT NULL,
  contact_no       VARCHAR(20)  NULL,
  address          VARCHAR(255) NULL,
  course           VARCHAR(100) NOT NULL,
  year_level       TINYINT NOT NULL,
  section          VARCHAR(20) NULL,
  guardian_name    VARCHAR(150) NULL,
  guardian_contact VARCHAR(20)  NULL,
  photo_url        VARCHAR(255) NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Who is logged in (one row per login / device)
CREATE TABLE user_tokens (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMP NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Sample students

Run this after creating the tables. It adds 5 students. **All of them use the password `password123`.**

```sql
USE student_profiling;

-- The long password value is password_hash('password123'), not the password itself
INSERT INTO users (username, email, password) VALUES
('juan',     'juan@example.com',     '$2y$10$CbPu3PnbDZu20J3wvmsvve843bTQLEwQocrstCg8qPd3FGUPLsGq2'),
('maria',    'maria@example.com',    '$2y$10$CbPu3PnbDZu20J3wvmsvve843bTQLEwQocrstCg8qPd3FGUPLsGq2'),
('angela',   'angela@example.com',   '$2y$10$CbPu3PnbDZu20J3wvmsvve843bTQLEwQocrstCg8qPd3FGUPLsGq2'),
('mark',     'mark@example.com',     '$2y$10$CbPu3PnbDZu20J3wvmsvve843bTQLEwQocrstCg8qPd3FGUPLsGq2'),
('kristine', 'kristine@example.com', '$2y$10$CbPu3PnbDZu20J3wvmsvve843bTQLEwQocrstCg8qPd3FGUPLsGq2');

-- Each profile is linked to its login by looking up the user's id
INSERT INTO students (user_id, student_no, first_name, middle_name, last_name, sex, birthdate,
                      contact_no, address, course, year_level, section, guardian_name, guardian_contact)
VALUES
((SELECT id FROM users WHERE username = 'juan'),     '2025-00123', 'Juan',     'Reyes',    'Dela Cruz',  'Male',   '2006-05-14', '09171234567', 'Lahug, Cebu City',        'BS Information Technology', 2, 'A', 'Ana Dela Cruz',     '09170000002'),
((SELECT id FROM users WHERE username = 'maria'),    '2024-00456', 'Maria',    'Lopez',    'Santos',     'Female', '2005-09-02', '09181234567', 'Banilad, Mandaue City',   'BS Computer Science',       3, 'B', 'Rosa Santos',       '09180000001'),
((SELECT id FROM users WHERE username = 'angela'),   '2026-00078', 'Angela',   'Cruz',     'Reyes',      'Female', '2007-02-21', '09191234567', 'Talamban, Cebu City',     'BS Information Technology', 1, 'C', 'Roberto Reyes',     '09190000003'),
((SELECT id FROM users WHERE username = 'mark'),     '2023-00310', 'Mark',     'Garcia',   'Villanueva', 'Male',   '2004-11-08', '09201234567', 'Poblacion, Talisay City', 'BS Computer Science',       4, 'A', 'Lorna Villanueva',  '09200000004'),
((SELECT id FROM users WHERE username = 'kristine'), '2025-00215', 'Kristine', 'Mendoza',  'Bautista',   'Female', '2006-07-30', '09211234567', 'Basak, Lapu-Lapu City',   'BS Information Systems',    2, 'B', 'Elena Bautista',    '09210000005');
```

| Username | Password | Name | Course |
|---|---|---|---|
| `juan` | `password123` | Juan Dela Cruz | BSIT 2-A |
| `maria` | `password123` | Maria Santos | BSCS 3-B |
| `angela` | `password123` | Angela Reyes | BSIT 1-C |
| `mark` | `password123` | Mark Villanueva | BSCS 4-A |
| `kristine` | `password123` | Kristine Bautista | BSIS 2-B |

You can log in with the username **or** the email.

---

## Using your own database

Your project will have its own tables and column names. The login works with any database as long as you follow these steps.

### Step 1: Connect to your database

In `api/db.php`, change the database name:

```php
$conn = new mysqli('localhost', 'root', '', 'your_database_name');
```

### Step 2: Check your login table

You need **one table that people log in with**. It doesn't have to be called `users`. It needs:

| Needs | Example in the sample | Could be in your project |
|---|---|---|
| A number id (primary key) | `users.id` | `accounts.account_id`, `students.student_id` |
| Something to log in with | `username` or `email` | `email`, `student_no` |
| A **hashed** password | `password` | `password`, `pass` |

If your names are different, change this query in `mobile_login.php`:

```php
// Sample:
$stmt = $conn->prepare('SELECT id, password FROM users WHERE username = ? OR email = ?');
$stmt->bind_param('ss', $username, $username);

// Example for a table "accounts" that logs in with email, id column "account_id", password column "pass":
$stmt = $conn->prepare('SELECT account_id AS id, pass AS password FROM accounts WHERE email = ?');
$stmt->bind_param('s', $username);
```

Using `AS id` and `AS password` lets the rest of the file stay the same.

### Step 3: Add the `user_tokens` table (required)

**Every project needs this table.** Without it, login fails with **"The user_tokens table is missing"**.

Make `user_id` point to **your** login table and its id column:

```sql
CREATE TABLE user_tokens (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMP NOT NULL,
  FOREIGN KEY (user_id) REFERENCES your_login_table(your_id_column) ON DELETE CASCADE
);
```

For example, `REFERENCES accounts(account_id)`.

If your login table **isn't** called `users`, also change the `JOIN` in `currentUser()` in `db.php`:

```php
// Sample:
$stmt = $conn->prepare(
    'SELECT u.id, u.username, u.email, t.id AS token_id
     FROM user_tokens t JOIN users u ON u.id = t.user_id
     WHERE t.token_hash = ? AND t.expires_at > NOW()'
);

// Example for "accounts":
$stmt = $conn->prepare(
    'SELECT a.account_id AS id, a.email, t.id AS token_id
     FROM user_tokens t JOIN accounts a ON a.account_id = t.user_id
     WHERE t.token_hash = ? AND t.expires_at > NOW()'
);
```

Keep `AS id` and `t.id AS token_id`. Other files use `$user['id']` and `$user['token_id']`.

### Step 4: Show your own data

The query that loads "who is logged in" is in `me.php` (and in `getStudentProfile()` in `db.php`, if you use your teacher's files). Change it to **your** table, using the logged-in id:

```php
$stmt = $conn->prepare('SELECT * FROM your_profile_table WHERE account_id = ?');
$stmt->bind_param('i', $user['id']);
```

Then in the app, change `src/app/(tabs)/profile.tsx` so it shows **your** column names (for example `student.first_name` becomes `student.fname` if that's your column). Also update the `type Student = { ... }` list at the top of that file.

### Step 5: Make sure passwords are hashed

`password_verify()` only works with passwords saved by `password_hash()`. If your table has **plain-text passwords** (like `12345`), login will always say "Invalid username or password".

To fix a password, make the hash with `hash.php` (see [Adding more users](#making-your-own-screens)) and paste it into the password column.

For new accounts, use a register page that saves passwords with `password_hash()`. See [`mobile_register.php`](#mobile_registerphp-create-a-new-account) for a sample.

### Why not just use `$_SESSION`?

PHP sessions use browser cookies, and those don't work reliably in a phone app. So each login gets its **own row** in `user_tokens`, and the app sends its token with every request. That means:

- **Several devices can be logged in at once.** A phone and a tablet each get their own token.
- **Logout only affects one device.** Only that device's row is deleted.
- **Logins expire.** A token stops working after **30 days** (`expires_at`).
- **Leaked tokens can't be used.** The table stores a **hash** of the token, not the token itself.

---

## Sample PHP login API

These are the files in `C:\xampp\htdocs\Student profiling\api\`, from the [API repo](https://github.com/gebeOCC/adet-final-project-api). This section walks through the important parts so you understand how they work.

### `db.php`: connection and helpers

Every other PHP file starts with `require __DIR__ . '/db.php';` so it can use `$conn` and these functions.

```php
<?php
header('Content-Type: application/json');

// Lets the web version of the app call this API (phones don't need it)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

mysqli_report(MYSQLI_REPORT_OFF);
$conn = new mysqli('localhost', 'root', '', 'student_profiling');
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed']);
    exit;
}

// Reads the JSON the app sent
function jsonInput() {
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

// Sends JSON back to the app and stops
function respond($status, $body) {
    http_response_code($status);
    echo json_encode($body);
    exit;
}
```

### `mobile_login.php`: check the password and give a token

The app sends:

```json
{ "username": "juan", "password": "password123" }
```

```php
<?php
require __DIR__ . '/db.php';

$data = jsonInput();
$username = trim($data['username'] ?? '');
$password = $data['password'] ?? '';

if ($username === '' || $password === '') {
    respond(422, ['success' => false, 'message' => 'Enter your username and password']);
}

// 1. Find the user (by username or email). Prepared statement = safe from SQL injection.
$stmt = $conn->prepare('SELECT id, password FROM users WHERE username = ? OR email = ?');
$stmt->bind_param('ss', $username, $username);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();

// 2. Check the password against the saved hash
if (!$user || !password_verify($password, $user['password'])) {
    respond(401, ['success' => false, 'message' => 'Invalid username or password']);
}

// 3. Make a random token (64 characters) for this login
$token = bin2hex(random_bytes(32));

// 4. Save only its HASH in user_tokens, valid for 30 days
$hash = hash('sha256', $token);
$stmt = $conn->prepare(
    'INSERT INTO user_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))'
);
$stmt->bind_param('is', $user['id'], $hash);
$stmt->execute();

// 5. Give the real token to the app. The app saves it and sends it back later.
respond(200, ['success' => true, 'token' => $token]);
```

The app gets back:

```json
{ "success": true, "token": "9f2c1a...e07b" }
```

Login only gives back the token. The app gets the student's profile afterwards from `me.php`, so `mobile_login.php` doesn't need to know about your profile table.

### `mobile_register.php`: create a new account

The app sends:

```json
{ "username": "ana", "email": "ana@example.com", "password": "secret123" }
```

```php
<?php
require __DIR__ . '/db.php';

$data = jsonInput();
$username = trim($data['username'] ?? '');
$email    = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

// 1. Check the input
if ($username === '' || $email === '' || $password === '') {
    respond(422, ['success' => false, 'message' => 'Fill in username, email and password']);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['success' => false, 'message' => 'Enter a valid email']);
}
if (strlen($password) < 6) {
    respond(422, ['success' => false, 'message' => 'Password must be at least 6 characters']);
}

// 2. Make sure the username and email are not taken yet
$stmt = $conn->prepare('SELECT id FROM users WHERE username = ? OR email = ?');
$stmt->bind_param('ss', $username, $email);
$stmt->execute();
if ($stmt->get_result()->fetch_assoc()) {
    respond(409, ['success' => false, 'message' => 'Username or email is already taken']);
}

// 3. Hash the password. NEVER save the plain password.
$hash = password_hash($password, PASSWORD_DEFAULT);

// 4. Save the new account
$stmt = $conn->prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
$stmt->bind_param('sss', $username, $email, $hash);
$stmt->execute();

respond(201, ['success' => true, 'message' => 'Account created. You can now log in.']);
```

Calling it from the app:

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

This sample only creates the **login** (the `users` row). A new account has no row in `students` yet, so its Profile tab shows "No profile yet". In your project, you can also ask for profile details on the register screen and `INSERT` them into your profile table, using the new id from `$conn->insert_id`.

---

## Using the token to know who is logged in

After login, PHP doesn't remember the user by itself. **Every request is new.** So the app has to say who it is each time, by sending its token in a header:

```
Authorization: Bearer 9f2c1a...e07b
```

PHP then looks that token up in `user_tokens` to find the user.

### PHP side: `currentUser()` (in `db.php`)

Add this to `db.php` so every file can use it:

```php
// Gets the token from the "Authorization: Bearer <token>" header
function bearerToken() {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($auth === '' && function_exists('getallheaders')) {
        $headers = array_change_key_case(getallheaders(), CASE_LOWER);
        $auth = $headers['authorization'] ?? '';
    }
    return preg_match('/Bearer\s+(\S+)/', $auth, $m) ? $m[1] : null;
}

// Returns the logged-in user, or null if the token is missing, wrong or expired
function currentUser($conn) {
    $token = bearerToken();
    if (!$token) return null;

    // Hash it the same way mobile_login.php did, then look it up
    $hash = hash('sha256', $token);
    $stmt = $conn->prepare(
        'SELECT u.id, u.username, u.email, t.id AS token_id
         FROM user_tokens t JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > NOW()'
    );
    $stmt->bind_param('s', $hash);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}
```

`.htaccess` (in the same `api` folder) makes sure Apache passes the header to PHP:

```
SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
```

### `me.php`: "Who is logged in?"

```php
<?php
require __DIR__ . '/db.php';

$user = currentUser($conn);
if (!$user) {
    respond(401, ['success' => false, 'message' => 'Not logged in']);
}

// $user['id'] is the logged-in user's id. Use it to get their profile.
$stmt = $conn->prepare('SELECT * FROM students WHERE user_id = ?');
$stmt->bind_param('i', $user['id']);
$stmt->execute();
$profile = $stmt->get_result()->fetch_assoc();

respond(200, ['success' => true, 'user' => $user, 'profile' => $profile]);
```

### `logout.php`: delete this device's token

```php
<?php
require __DIR__ . '/db.php';

$user = currentUser($conn);
if ($user) {
    $stmt = $conn->prepare('DELETE FROM user_tokens WHERE id = ?');
    $stmt->bind_param('i', $user['token_id']);
    $stmt->execute();
}
respond(200, ['success' => true]);
```

### App side: save the token, then send it

**On login** (`src/app/index.tsx`), save the token:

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
}
```

**On any other screen**, read the token and send it:

```tsx
const token = await AsyncStorage.getItem("token");

const response = await fetch(`${API_URL}/me.php`, {
  headers: { Authorization: `Bearer ${token}` },
});
const data = await response.json();

if (data.success) {
  console.log("Logged in as", data.profile.first_name);
} else {
  // Token is wrong or expired: go back to login
  await AsyncStorage.removeItem("token");
  router.replace("/");
}
```

### Making your own endpoint for logged-in users

Every endpoint that needs to know **who** is asking follows the same pattern. For example, `api/my-grades.php`:

```php
<?php
require __DIR__ . '/db.php';

$user = currentUser($conn);           // 1. who is asking?
if (!$user) {
    respond(401, ['success' => false, 'message' => 'Not logged in']);
}

// 2. Only get THIS user's data, using $user['id'] (never an id sent by the app)
$stmt = $conn->prepare('SELECT subject, grade FROM grades WHERE user_id = ?');
$stmt->bind_param('i', $user['id']);
$stmt->execute();
$grades = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

respond(200, ['success' => true, 'grades' => $grades]);
```

> ⚠️ Use `$user['id']` from the token, **not** a user id that the app sends. Otherwise anyone could change the id and see another student's data.

You can see the tokens yourself: log in, open `user_tokens` in phpMyAdmin and a new row appears. Press Logout and the row disappears.

---

## Making your own screens

**Add a new tab:**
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

**Adding more users:** passwords must be hashed. Make a file `api/hash.php`:

```php
<?php echo password_hash('password123', PASSWORD_DEFAULT);
```

Open it in the browser, copy the result, and paste it into the `password` column when you insert a user in phpMyAdmin. Delete `hash.php` afterwards.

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
| "Database connection failed" | Is MySQL running? Is the database name in `api/db.php` correct? |
| "Invalid username or password" | Did you add the [sample students](#sample-students)? In your own database, passwords must be saved with `password_hash()`. Plain-text passwords won't work. See [Step 5](#step-5-make-sure-passwords-are-hashed). |
| "The user_tokens table is missing" | Create the `user_tokens` table in your database. See [Step 3](#step-3-add-the-user_tokens-table-required). |
| `me.php` always says "Not logged in" | Check that `.htaccess` is in the `api` folder, and that the app sends `Authorization: Bearer <token>`. |
| Logged in, then sent back to login | Your token was deleted or expired. Log in again. |
| Changes in code don't show | Stop the server and run `npx expo start --clear`. |
| Works in Expo Go but not in the APK | Keep `usesCleartextTraffic` in `app.json`, and check the IP in `src/config.ts` before building. See [Building an APK](#building-an-apk). |
| Profile says "No profile yet" | The account has a login but no row in your profile table. Add one for that user's id. |
