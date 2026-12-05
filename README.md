# 🌸 Petal & Dew — Botanical Studio Florist Booking System

Web-based florist reservation and studio operations platform built with **Next.js (App Router)**, **Tailwind CSS**, and **Supabase**. Developed by **Group 2 (Path A: Florist Booking)** for the ISAPMD Final Project.

## ✨ Key Features

### Customer Portal
- **Curated Bouquet Catalog:** Browse arrangements by category (*Anniversary, Birthday, Graduation, Wedding*), search by keyword, sort by price, and check live stock availability.
- **Interactive Booking Bag & Dynamic QRIS:** Add multiple bouquets, schedule delivery/pick-up dates, include custom greeting card notes, and pay via **Dynamic QRIS** (auto-encoded with total order amount) or Bank Transfer.
- **Mandatory Payment Proof Upload:** Upload transfer receipts directly to Supabase Cloud Storage (`payment-proofs`).
- **Real-Time Tracking & Digital Pick-Up Pass:** Track order status (`Pending` → `Confirmed` → `Ready` → `Completed`), view Official Payment Receipts, and download a clean **1-page PDF Pick-Up Pass** with a unique scannable QR code (`PICKUP-XXXXXX`).

### Admin Studio Portal
- **Booking & Payment Verification:** Inspect uploaded customer transfer proofs, approve/reject orders, and issue Official E-Receipts to customer accounts.
- **Cashier QR Pick-Up Verification:** Scan customer QR Pick-Up Passes or enter `PICKUP-XXXXXX` codes to verify paid orders and mark handovers as `Completed`.
- **Product & Stock Management (CRUD):** Create, edit, delete bouquets, upload product photography (`product-images`), and toggle live stock status.
- **Sales & Revenue Reports:** Generate date-filtered *Booking & Revenue* and *Bouquet Sales Performance* reports with CSV export and print-ready PDF support.

## 🛠️ Tech Stack
- **Frontend:** Next.js 15+, React, Tailwind CSS, Lucide Icons
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row Level Security, Cloud Storage)

## 🚀 Local Setup & Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/christalonibala-debug/petal-dew-florist-booking.git https://github.com/christalonibala-debug/petal-dew-florist-booking.git
   cd petal-dew-florist-booking