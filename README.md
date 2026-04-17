# CarRental-fullstack

## Project Overview

CarRental-fullstack is a full-stack car rental application with a React + Vite frontend and an Express + MongoDB backend. The platform supports:
- user signup/login and booking workflow
- owner role upgrade and car listing management
- availability check, booking creation, and booking status management
- dashboard report generation and PDF export for owners

## Architecture

```
CarRental-fullstack/
├── client/            # React frontend
└── server/            # Express backend
```

### Frontend
- React 19
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- React Hot Toast
- jsPDF + html2canvas

### Backend
- Node.js + Express
- MongoDB via Mongoose
- JWT authentication
- bcrypt password hashing
- ImageKit image upload
- Multer file handling
- CORS support

## Features

### User Features
- register and login
- browse all available cars
- search cars by brand, model, category, or transmission
- view car details
- select pickup and return dates
- create bookings
- view booking history

### Owner Features
- request owner role upgrade
- list new cars with image upload
- view and manage owned car listings
- toggle car availability
- delete car listings
- view owner bookings
- update booking status (pending, confirmed, cancelled)
- owner dashboard with statistics, revenue, and recent bookings
- export dashboard report to PDF

## Frontend Pages

- `/` — Home page with hero section, featured cars, promo sections, and newsletter
- `/cars` — Car browsing with search and availability filtering
- `/car-details/:id` — Car details and booking form
- `/my-bookings` — User booking history
- `/owner` — Owner dashboard layout
- `/owner/add-car` — List a new car
- `/owner/manage-cars` — Manage owned car listings
- `/owner/manage-bookings` — Manage customer bookings

## API Endpoints

### User Routes
- `POST /api/user/register` — register a new user
- `POST /api/user/login` — login existing user
- `GET /api/user/data` — get current user profile (protected)
- `GET /api/user/cars` — get all available cars

### Owner Routes
- `POST /api/owner/change-role` — upgrade user to owner
- `POST /api/owner/add-car` — add a new car listing (protected)
- `GET /api/owner/cars` — list cars owned by current user
- `POST /api/owner/toggle-car` — toggle car availability
- `POST /api/owner/delete-car` — delete a car listing
- `GET /api/owner/dashboard` — fetch owner dashboard analytics
- `POST /api/owner/update-image` — upload/update owner profile image

### Booking Routes
- `POST /api/bookings/check-availability` — search available cars by location and date range
- `POST /api/bookings/create` — create a new booking (protected)
- `GET /api/bookings/user` — get current user bookings
- `GET /api/bookings/owner` — get bookings for owner cars
- `POST /api/bookings/change-status` — update booking status (protected)

## Data Models

### User
- `name`: String
- `email`: String (unique)
- `password`: String (hashed)
- `role`: `user` | `owner`
- `image`: String

### Car
- `owner`: User reference
- `brand`, `model`, `year`
- `category`, `location`
- `seating_capacity`, `fuel_type`, `transmission`
- `pricePerDay`
- `description`
- `image`
- `isAvaliable`

### Booking
- `car`: Car reference
- `user`: User reference
- `owner`: User reference
- `pickupDate`, `returnDate`
- `price`
- `status`: `pending` | `confirmed` | `cancelled`

## Environment Variables

### Server `.env`

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
```

> Do not commit actual `.env` files to GitHub. Use `.env.example` files for collaborators and keep real secrets local.

### Client `.env`

```env
VITE_BASE_URL=http://localhost:3000
VITE_CURRENCY=$
```

## Installation

### Backend

```bash
cd server
npm install
```

### Frontend

```bash
cd client
npm install
```

## Run Locally

Start the backend:

```bash
cd server
npm run server
```

Start the frontend:

```bash
cd client
npm run dev
```

Open the browser at the URL shown by Vite (usually `http://localhost:5173`).

## Notes

- The backend uses JWT tokens sent via `Authorization` header.
- Image uploads are handled by Multer and stored through ImageKit.
- Booking price is calculated as `pricePerDay * numberOfDays`.
- Owner dashboard calculations include monthly revenue, booking summaries, and top-performing cars.

## Future Improvements

- add payment gateway integration
- improve search filters by location, date, and category
- add user profile and image upload features
- add admin role and permission controls
- add validation and error handling for all form inputs
