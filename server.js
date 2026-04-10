// backend/server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const Book = require('./models/Book');
const News = require('./models/News');
const User = require('./models/User');
const Order = require('./models/Order');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/userRoutes');
const { sendOrderConfirmationEmail, sendOrderStatusUpdateEmail } = require('./utils/emailService');
const app = express();
app.use(cors());
app.use(express.json());

// Expose the "uploads" folder so the frontend can display the images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes); // This links the /api/users URL to your new router

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// Connect to Database
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch((err) => console.error('❌ Failed to connect to MongoDB', err));

// --- HELPER FUNCTION FOR MULTI-LANGUAGE DATA ---
// FormData sends everything as strings. We must parse our language objects back into JSON.
const parseMultiLangFields = (body) => {
    const parsedBody = { ...body };
    const multiLangFields = ['name', 'title', 'description', 'category', 'author', 'language'];

    multiLangFields.forEach(field => {
        if (parsedBody[field] && typeof parsedBody[field] === 'string') {
            try {
                parsedBody[field] = JSON.parse(parsedBody[field]);
            } catch (err) {
                console.error(`Error parsing ${field}:`, err);
            }
        }
    });
    return parsedBody;
};


// --- API ROUTES ---

// 1. GET all books
app.get('/api/books', async (req, res) => {
    try {
        const books = await Book.find().sort({ createdAt: -1 });
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching books' });
    }
});

// 1.5 GET books with discount
app.get('/api/books/discount', async (req, res) => {
    try {
        const books = await Book.find({ hasDiscount: true }).limit(5).sort({ createdAt: -1 });
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching discounted books' });
    }
});

// 1.6 GET latest books
app.get('/api/books/latest', async (req, res) => {
    try {
        const books = await Book.find().limit(5).sort({ createdAt: -1 });
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching latest books' });
    }
});

// 1.7 GET random books
app.get('/api/books/random', async (req, res) => {
    try {
        const books = await Book.aggregate([{ $sample: { size: 5 } }]);
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching random books' });
    }
});

// 1.7.5 GET bestseller books
app.get('/api/books/bestseller', async (req, res) => {
    try {
        const books = await Book.find({ bestseller: true }).limit(5).sort({ createdAt: -1 });
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching bestseller books' });
    }
});

// 1.8 GET a single book by ID
app.get('/api/books/:id', async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({ message: 'Book not found' });
        }
        res.json(book);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching book' });
    }
});

// 2. CREATE a book (Handles both File Upload and Image URL)
app.post('/api/books', upload.single('imageFile'), async (req, res) => {
    try {
        // Parse the strings back into objects!
        const parsedBody = parseMultiLangFields(req.body);
        const { name, description, imageUrl, category, author, publishinghouse, language, pages, price, hasDiscount, discountedPrice, bestseller } = parsedBody;

        // Decide which image to use (File takes priority over URL)
        let finalImage = '';
        if (req.file) {
            finalImage = `http://localhost:5000/uploads/${req.file.filename}`;
        } else if (imageUrl) {
            finalImage = imageUrl;
        }

        const newBook = new Book({
            name, description, image: finalImage, category, author, publishinghouse, language, pages, price: parseFloat(price), hasDiscount: hasDiscount === 'true' || hasDiscount === true, discountedPrice: discountedPrice ? parseFloat(discountedPrice) : null, bestseller: bestseller === 'true' || bestseller === true
        });

        await newBook.save();
        res.status(201).json(newBook);
    } catch (error) {
        console.error('Error saving book:', error);
        res.status(500).json({ message: 'Error saving book' });
    }
});

// 3. UPDATE a book
app.put('/api/books/:id', upload.single('imageFile'), async (req, res) => {
    try {
        // Parse the strings back into objects!
        const parsedBody = parseMultiLangFields(req.body);
        const { name, description, imageUrl, category, author, publishinghouse, language, pages, price, hasDiscount, discountedPrice, bestseller } = parsedBody;

        let updateData = { name, description, category, author, publishinghouse, language, pages, price: parseFloat(price), hasDiscount: hasDiscount === 'true' || hasDiscount === true, discountedPrice: discountedPrice ? parseFloat(discountedPrice) : null, bestseller: bestseller === 'true' || bestseller === true };

        // Only update image if a new one is provided
        if (req.file) {
            updateData.image = `http://localhost:5000/uploads/${req.file.filename}`;
        } else if (imageUrl) {
            updateData.image = imageUrl;
        }

        const updatedBook = await Book.findByIdAndUpdate(req.params.id, updateData, { new: true });
        res.json(updatedBook);
    } catch (error) {
        console.error('Error updating book:', error);
        res.status(500).json({ message: 'Error updating book' });
    }
});

// 4. DELETE a book
app.delete('/api/books/:id', async (req, res) => {
    try {
        await Book.findByIdAndDelete(req.params.id);
        res.json({ message: 'Book deleted successfully!' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting book' });
    }
});

// --- DASHBOARD STATS ENDPOINT (ROLE-BASED) ---
app.get('/api/dashboard/stats', async (req, res) => {
    try {
        const role = req.query.role || 'user'; // Get role from query parameter
        const totalBooks = await Book.countDocuments();
        const discountedBooks = await Book.countDocuments({ hasDiscount: true });
        const recentBooks = await Book.find().sort({ createdAt: -1 }).limit(5);

        // Base response for all roles
        const response = {
            totalBooks,
            discountedBooks,
            recentBooks
        };

        // Only admin can see sensitive financial data
        if (role === 'admin') {
            const totalUsers = await User.countDocuments();
            const allBooks = await Book.find();

            // Calculate total revenue (sum of discounted prices for discounted books + regular prices for non-discounted)
            let totalRevenue = 0;
            allBooks.forEach(book => {
                if (book.hasDiscount && book.discountedPrice) {
                    totalRevenue += book.discountedPrice;
                } else {
                    totalRevenue += book.price || 0;
                }
            });

            // Get books by category 
            // Note: Since category is now a multi-lang object, this aggregation groups by the entire object. 
            // In the future, you might want to change it to group by a specific language like '$category.en'
            const booksByCategory = await Book.aggregate([
                { $group: { _id: '$category', count: { $sum: 1 } } },
                { $sort: { count: -1 } }
            ]);

            // Get average book price
            const avgPrice = await Book.aggregate([
                { $group: { _id: null, average: { $avg: '$price' } } }
            ]);

            response.totalUsers = totalUsers;
            response.totalRevenue = totalRevenue.toFixed(2);
            response.averagePrice = avgPrice[0]?.average?.toFixed(2) || 0;
            response.booksByCategory = booksByCategory;
            response.isAdmin = true;
        } else {
            response.isAdmin = false;
        }

        res.json(response);
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
    }
});

// --- NEWS API ROUTES ---

// GET all news
app.get('/api/news', async (req, res) => {
    try {
        const news = await News.find().sort({ createdAt: -1 });
        res.json(news);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching news' });
    }
});

// GET a single news by ID
app.get('/api/news/:id', async (req, res) => {
    try {
        const newsItem = await News.findById(req.params.id);
        if (!newsItem) {
            return res.status(404).json({ message: 'News not found' });
        }
        res.json(newsItem);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching news' });
    }
});

// CREATE a news item (Handles both File Uploads and Image URLs)
app.post('/api/news', upload.array('imageFiles', 10), async (req, res) => {
    try {
        const parsedBody = parseMultiLangFields(req.body);
        const { title, description, imageUrls, date, author } = parsedBody;

        let imagesArray = [];

        // Add uploaded files
        if (req.files && req.files.length > 0) {
            req.files.forEach((file) => {
                imagesArray.push(`http://localhost:5000/uploads/${file.filename}`);
            });
        }

        // Add image URLs (as a comma-separated string from form, so we split them)
        if (imageUrls) {
            const urlsArray = typeof imageUrls === 'string'
                ? imageUrls.split(',').map((url) => url.trim()).filter(Boolean)
                : [];
            imagesArray.push(...urlsArray);
        }

        const newNews = new News({
            title,
            description,
            images: imagesArray,
            date: date ? new Date(date) : new Date(),
            author: author || 'Admin'
        });

        await newNews.save();
        res.status(201).json(newNews);
    } catch (error) {
        console.error('Error saving news:', error);
        res.status(500).json({ message: 'Error saving news' });
    }
});

// UPDATE a news item
app.put('/api/news/:id', upload.array('imageFiles', 10), async (req, res) => {
    try {
        const parsedBody = parseMultiLangFields(req.body);
        const { title, description, imageUrls, date, author } = parsedBody;

        let imagesArray = [];

        // Add uploaded files
        if (req.files && req.files.length > 0) {
            req.files.forEach((file) => {
                imagesArray.push(`http://localhost:5000/uploads/${file.filename}`);
            });
        }

        // Add image URLs
        if (imageUrls) {
            const urlsArray = typeof imageUrls === 'string'
                ? imageUrls.split(',').map((url) => url.trim()).filter(Boolean)
                : [];
            imagesArray.push(...urlsArray);
        }

        // If no new images provided, keep existing ones
        let updateData = {
            title,
            description,
            date: date ? new Date(date) : new Date(),
            author: author || 'Admin'
        };

        if (imagesArray.length > 0) {
            updateData.images = imagesArray;
        }

        const updatedNews = await News.findByIdAndUpdate(req.params.id, updateData, { new: true });
        res.json(updatedNews);
    } catch (error) {
        console.error('Error updating news:', error);
        res.status(500).json({ message: 'Error updating news' });
    }
});

// DELETE a news item
app.delete('/api/news/:id', async (req, res) => {
    try {
        await News.findByIdAndDelete(req.params.id);
        res.json({ message: 'News deleted successfully!' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting news' });
    }
});

// --- ORDER API ROUTES ---

// 1. CREATE a new order
app.post('/api/orders', async (req, res) => {
    try {
        const { userId, books, totalPrice, customerInfo, deliveryAddress, paymentInfo } = req.body;

        console.log('POST /api/orders received:', {
            userId,
            booksCount: Array.isArray(books) ? books.length : 'not_array',
            totalPrice,
            hasCustomerInfo: !!customerInfo,
            hasDeliveryAddress: !!deliveryAddress
        });

        // Validate required fields
        if (!userId) {
            return res.status(400).json({ message: 'Missing userId' });
        }
        if (!Array.isArray(books) || books.length === 0) {
            return res.status(400).json({ message: 'books must be a non-empty array' });
        }
        if (!totalPrice || totalPrice <= 0) {
            return res.status(400).json({ message: 'totalPrice is required and must be > 0' });
        }
        if (!customerInfo || !customerInfo.name || !customerInfo.email || !customerInfo.phone) {
            return res.status(400).json({ message: 'customerInfo missing required fields (name, email, phone)' });
        }
        if (!deliveryAddress || !deliveryAddress.street || !deliveryAddress.city || !deliveryAddress.postalCode || !deliveryAddress.country) {
            return res.status(400).json({ message: 'deliveryAddress missing required fields' });
        }

        const newOrder = new Order({
            userId,
            books,
            totalPrice,
            customerInfo,
            deliveryAddress,
            paymentInfo: {
                method: paymentInfo?.method || 'card',
                transactionId: paymentInfo?.transactionId,
                processedAt: new Date(),
                lastFourDigits: paymentInfo?.lastFourDigits
            },
            status: 'pending'
        });

        await newOrder.save();

        // Send confirmation email
        await sendOrderConfirmationEmail(customerInfo.email, newOrder);

        res.status(201).json(newOrder);
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error creating order', error: error.message });
    }
});

// 2. GET all orders (Admin)
app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching orders' });
    }
});

// 3. GET user's orders
app.get('/api/orders/user/:userId', async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.params.userId })
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching user orders' });
    }
});

// 4. GET single order by ID
app.get('/api/orders/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('userId', 'name email');
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching order' });
    }
});

// 5. UPDATE order status (Admin)
app.put('/api/orders/:id/status', async (req, res) => {
    try {
        const { status } = req.body;

        const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'on-the-road', 'delivered', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status, updatedAt: new Date() },
            { new: true }
        ).populate('userId', 'name email');

        // Send status update email
        await sendOrderStatusUpdateEmail(order.customerInfo.email, order, status);

        res.json(order);
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ message: 'Error updating order status' });
    }
});

// 6. UPDATE order (User - only certain fields)
app.put('/api/orders/:id', async (req, res) => {
    try {
        const { notes } = req.body;
        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { notes, updatedAt: new Date() },
            { new: true }
        );
        res.json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error updating order' });
    }
});

// 7. DELETE order (Admin - only pending orders)
app.delete('/api/orders/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.status !== 'pending') {
            return res.status(400).json({ message: 'Can only delete pending orders' });
        }

        await Order.findByIdAndDelete(req.params.id);
        res.json({ message: 'Order deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting order' });
    }
});

// CONTACT FORM ROUTE
const { submitContact } = require('./controller/contactController');
app.post('/api/contact', submitContact);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));