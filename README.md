# OralVis

OralVis is a web-based platform for dental case management and annotation. It allows patients to submit dental images and notes, and enables admins (dentists) to review, annotate, and generate treatment reports in PDF format.

## Project Structure

This repository contains two main directories:

- `client/` – Frontend React application (Vite)
- `server/` – Backend Node.js/Express API

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/KarthikSbrshB/oralvis.git
cd oralvis
```

### 2. Install Dependencies

You need to install dependencies for both the client and server:

#### For the server:

```bash
cd server
npm install
```

#### For the client:

```bash
cd ../client
npm install
```

### 3. Running the Applications

You need to run both the server and client in separate terminals.

#### Start the server:

```bash
cd server
npm run dev
```

#### Start the client:

```bash
cd client
npm run dev
```

The client will typically run on [http://localhost:5173](http://localhost:5173) and the server on [http://localhost:5000](http://localhost:5000) (or as configured in your `.env` files).

## Application Flow

### Registration & Login

1. **Register:**
	- Click on the **Register** button on the login page.
	- You can register as either an **Admin** (dentist) or a **Patient**.

2. **Login:**
	- Use your credentials to log in as either role.

### Patient Features

- **View Submissions:** Patients can see their own previous submissions.
- **Submit Entry:** Patients can submit a new entry, including:
  - Uploading images of their teeth
  - Adding a note describing their condition, pain, etc.
- **View Reports:** Once an admin generates a report for a submission, the patient can view and download the PDF report from their dashboard.

### Admin Features

- **View All Submissions:** Admins can see all patient submissions.
- **Annotate Images:** Admins can annotate submitted images directly in the dashboard.
- **Suggest Treatments & Notes:** Admins can add treatment suggestions and notes for each submission.
- **Generate PDF Report:** After reviewing and annotating, admins can generate a PDF report for the patient. The report follows the guidelines specified in the challenge.

### Report Generation & Access

- Once the admin generates a report, it becomes available to the patient for viewing and download.
- The report is formatted according to the challenge guidelines.

## Technologies Used

- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express, MongoDB (or as configured)

## Environment Variables

Both `client` and `server` directories may require their own `.env` files for configuration (e.g., API URLs, database URIs, JWT secrets). Refer to the sample `.env` files if provided.

## Contribution

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

This project is for educational and challenge purposes.
