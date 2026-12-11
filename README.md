# 🚀 Employee Attendance Automation System

A secure, full-stack Employee Attendance Management System built using
**Next.js, Node.js, Express, and MongoDB**.

## 📌 Project Overview

This system automates employee attendance tracking by:

-   Recording login and logout time
-   Calculating total working hours
-   Applying configurable late-arrival, day-end, and required-hours rules (defaults: 9:30 AM, 6:30 PM, and 8 hours IST)
-   Marking incomplete attendance when required daily hours are not met
-   Providing admin dashboard, attendance corrections, and CSV export

------------------------------------------------------------------------

## 🛠 Tech Stack

### Frontend

-   Next.js
-   Tailwind CSS

### Backend

-   Node.js
-   Express.js

### Database

-   MongoDB (Atlas)

### Security

-   JWT Authentication (Bearer Token)
-   bcrypt Password Hashing
-   Role-based Authorization

------------------------------------------------------------------------

## 👥 User Roles

### Employee

-   Register & Login
-   Mark attendance (login)
-   Mark logout
-   View attendance history
-   Submit leave requests when enabled for the employee

### Admin

-   View all attendance records
-   Filter and correct attendance by date and employee
-   Review and manage leave requests
-   Create departments, assign employees, and configure attendance/leave access per employee
-   Configure organization attendance rules
-   Review the administrative activity log
-   Add administrator accounts from Settings (workspace owner only)
-   Edit admin profile and change password
-   Export CSV reports

------------------------------------------------------------------------

## 👨‍💻 Developed By

Surya\
Full Stack Developer (Next.js + Node.js)

## Local setup

1. Copy `server/.env.example` to `server/.env` and configure MongoDB and JWT settings.
2. Copy `client/.env.example` to `client/.env.local` and set the backend URL.
3. Install and start the backend:
   `cd server && npm ci && npm run dev`
4. Install and start the frontend:
   `cd client && npm ci && npm run dev`
