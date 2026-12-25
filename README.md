# 🛡️ PingGuard – Website Uptime Monitoring System

PingGuard is a website monitoring web application built using the **MERN stack**.  
It helps users track the **uptime of their websites**, view **response-time analytics**, and get **email alerts** when a website goes down or recovers.

---

## 🚀 Live Demo
🔗 https://ping-guard-seven.vercel.app/

---

## 🚀 Key Features

- 🔐 JWT-based secure authentication
- ➕ Add and manage website monitors (checked every 1, 5 or 10 minutes)
- 🔎 Automatic UP / DOWN detection with a configurable failure threshold
- 🚨 Incident tracking with downtime duration
- 📧 Email alerts when a website goes down and when it recovers
- 📊 Dashboard with:
  - Current status of every website
  - Average response time
  - 24-hour uptime percentage
  - Response-time charts
- 🛡️ Protection against unsafe URLs (SSRF protection)
- 👤 User-specific data isolation
- 🌐 Frontend on Vercel, backend on Render

---

## 🛠️ Tech Stack

- **Frontend:** React.js, Vite, Recharts
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT (JSON Web Token)
- **Email:** Nodemailer
- **Scheduling:** node-cron
- **Deployment:** Vercel (frontend), Render (backend)

---

## ⚙️ How It Works

1. A scheduler runs every minute and finds the monitors that are due for a check.
2. Each website is checked. It fails if it times out, cannot be reached, returns an error status (400 or higher), or is missing the expected text.
3. When a website fails enough times in a row, it is marked **DOWN**, an incident is opened and an alert email is sent.
4. When the website responds normally again, the incident is closed and a recovery email is sent.

---

## 📊 Dashboard Overview

The dashboard provides:
- Summary of all monitored websites
- Up / down status for each website
- Average response time and uptime percentage
- Incident history with downtime duration
- Alert settings (alert email, failure threshold, email on/off)

---

## ⭐ Conclusion

PingGuard is a practical MERN stack project focused on real-world website monitoring, showcasing **secure authentication**, **background job scheduling**, **email alerts**, **analytics**, and **deployment skills**.
