import imagekit from "../configs/imageKit.js";
import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import User from "../models/User.js";
import fs from "fs";


// API to Change Role of User
export const changeRoleToOwner = async (req, res)=>{
    try {
        const {_id} = req.user;
        await User.findByIdAndUpdate(_id, {role: "owner"})
        res.json({success: true, message: "Now you can list cars"})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// API to List Car

export const addCar = async (req, res)=>{
    try {
        const {_id} = req.user;
        let car = JSON.parse(req.body.carData);
        const imageFile = req.file;

        // Upload Image to ImageKit
        const fileBuffer = fs.readFileSync(imageFile.path)
        const response = await imagekit.upload({
            file: fileBuffer,
            fileName: imageFile.originalname,
            folder: '/cars'
        })

        // optimization through imagekit URL transformation
        var optimizedImageUrl = imagekit.url({
            path : response.filePath,
            transformation : [
                {width: '1280'}, // Width resizing
                {quality: 'auto'}, // Auto compression
                { format: 'webp' }  // Convert to modern format
            ]
        });

        const image = optimizedImageUrl;
        await Car.create({...car, owner: _id, image})

        res.json({success: true, message: "Car Added"})

    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// API to List Owner Cars
export const getOwnerCars = async (req, res)=>{
    try {
        const {_id} = req.user;
        const cars = await Car.find({owner: _id })
        res.json({success: true, cars})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// API to Toggle Car Availability
export const toggleCarAvailability = async (req, res) =>{
    try {
        const {_id} = req.user;
        const {carId} = req.body
        const car = await Car.findById(carId)

        // Checking is car belongs to the user
        if(car.owner.toString() !== _id.toString()){
            return res.json({ success: false, message: "Unauthorized" });
        }

        car.isAvaliable = !car.isAvaliable;
        await car.save()

        res.json({success: true, message: "Availability Toggled"})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// Api to delete a car
export const deleteCar = async (req, res) =>{
    try {
        const {_id} = req.user;
        const {carId} = req.body
        const car = await Car.findById(carId)

        // Checking is car belongs to the user
        if(car.owner.toString() !== _id.toString()){
            return res.json({ success: false, message: "Unauthorized" });
        }

        car.owner = null;
        car.isAvaliable = false;

        await car.save()

        res.json({success: true, message: "Car Removed"})
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// API to get Dashboard Data
export const getDashboardData = async (req, res) =>{
    try {
        const { _id, role } = req.user;

        if(role !== 'owner'){
            return res.json({ success: false, message: "Unauthorized" });
        }

        const cars = await Car.find({owner: _id})
        const bookings = await Booking.find({ owner: _id }).populate('car').sort({ createdAt: -1 });

        const pendingBookings = await Booking.find({owner: _id, status: "pending" })
        const completedBookings = await Booking.find({owner: _id, status: "confirmed" })

        const monthlyRevenue = bookings.slice().filter(booking => booking.status === 'confirmed').reduce((acc, booking)=> acc + booking.price, 0)

        const createMonthKey = (date) => `${date.getFullYear()}-${date.getMonth() + 1}`
        const bookingMonthStats = new Map()
        const carSalesMap = new Map()
        const categorySalesMap = new Map()
        const locationSalesMap = new Map()
        const statusSummary = {
          pending: { bookings: 0, revenue: 0 },
          confirmed: { bookings: 0, revenue: 0 },
          cancelled: { bookings: 0, revenue: 0 },
        }

        bookings.forEach((booking) => {
          const bookDate = booking.createdAt || new Date()
          const monthKey = createMonthKey(bookDate)
          const monthStats = bookingMonthStats.get(monthKey) || { bookings: 0, revenue: 0 }
          monthStats.bookings += 1
          if(booking.status === 'confirmed') monthStats.revenue += booking.price
          bookingMonthStats.set(monthKey, monthStats)

          statusSummary[booking.status] = {
            bookings: statusSummary[booking.status].bookings + 1,
            revenue: statusSummary[booking.status].revenue + booking.price,
          }

          if (booking.status === 'confirmed' && booking.car) {
            const carName = `${booking.car.brand} ${booking.car.model}`
            const carStats = carSalesMap.get(carName) || { trips: 0, revenue: 0, category: booking.car.category || 'Unknown' }
            carStats.trips += 1
            carStats.revenue += booking.price
            carSalesMap.set(carName, carStats)

            const categoryName = booking.car.category || 'Unspecified'
            const catStats = categorySalesMap.get(categoryName) || { bookings: 0, revenue: 0 }
            catStats.bookings += 1
            catStats.revenue += booking.price
            categorySalesMap.set(categoryName, catStats)

            const locationName = booking.car.location || 'Unknown'
            const locationStats = locationSalesMap.get(locationName) || { bookings: 0, revenue: 0 }
            locationStats.bookings += 1
            locationStats.revenue += booking.price
            locationSalesMap.set(locationName, locationStats)
          }
        })

        const now = new Date()
        const months = Array.from({ length: 6 }, (_, index) => {
          const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
          const key = createMonthKey(date)
          const stats = bookingMonthStats.get(key) || { bookings: 0, revenue: 0 }
          return {
            month: `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`,
            bookings: stats.bookings,
            revenue: stats.revenue,
          }
        })

        const salesByCar = Array.from(carSalesMap.entries()).map(([car, stats]) => ({ car, ...stats }))
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 8)

        const categorySales = Array.from(categorySalesMap.entries()).map(([category, stats]) => ({ category, ...stats }))
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 8)

        const locationSales = Array.from(locationSalesMap.entries()).map(([location, stats]) => ({ location, ...stats }))
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 8)

        const availabilitySummary = cars.map(car => ({
          car: `${car.brand} ${car.model}`,
          category: car.category,
          location: car.location,
          status: car.isAvaliable ? 'Available' : 'Unavailable',
        }))

        const bookingStatusSummary = Object.entries(statusSummary).map(([status, stats]) => ({
          status,
          bookings: stats.bookings,
          revenue: stats.revenue,
        }))

        const dashboardData = {
            totalCars: cars.length,
            totalBookings: bookings.length,
            pendingBookings: pendingBookings.length,
            completedBookings: completedBookings.length,
            recentBookings: bookings.slice(0,3),
            monthlyRevenue,
            bookingsByMonth: months,
            salesByCar,
            categorySales,
            locationSales,
            bookingStatusSummary,
            availabilitySummary,
        }

        res.json({ success: true, dashboardData });

    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}

// API to update user image

export const updateUserImage = async (req, res)=>{
    try {
        const { _id } = req.user;

        const imageFile = req.file;

        // Upload Image to ImageKit
        const fileBuffer = fs.readFileSync(imageFile.path)
        const response = await imagekit.upload({
            file: fileBuffer,
            fileName: imageFile.originalname,
            folder: '/users'
        })

        // optimization through imagekit URL transformation
        var optimizedImageUrl = imagekit.url({
            path : response.filePath,
            transformation : [
                {width: '400'}, // Width resizing
                {quality: 'auto'}, // Auto compression
                { format: 'webp' }  // Convert to modern format
            ]
        });

        const image = optimizedImageUrl;

        await User.findByIdAndUpdate(_id, {image});
        res.json({success: true, message: "Image Updated" })

    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message})
    }
}   