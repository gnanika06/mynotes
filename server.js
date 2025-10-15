
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const app = express();
const PORT = process.env.PORT || 5000;

// --- MIDDLEWARE SETUP ---
app.use(express.json()); 
app.use(express.static('public')); 

// Express Session
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
}));

// Passport Middleware
app.use(passport.initialize());
app.use(passport.session());

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log('MongoDB Connected!'))
  .catch(err => console.log(err));

// --- MONGOOSE SCHEMAS & MODELS ---
const userSchema = new mongoose.Schema({
    googleId: String,
    displayName: String,
});
const User = mongoose.model('User', userSchema);

const noteSchema = new mongoose.Schema({
    text: String,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});
const Note = mongoose.model('Note', noteSchema);


passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: '/auth/google/callback'
},
async (accessToken, refreshToken, profile, done) => {
    // Find or create a user
    try {
        let user = await User.findOne({ googleId: profile.id });
        if (user) {
            return done(null, user); // User exists
        }
        // User doesn't exist, create a new one
        user = await new User({
            googleId: profile.id,
            displayName: profile.displayName
        }).save();
        return done(null, user);
    } catch (err) {
        return done(err, null);
    }
}));

// Serialize and Deserialize User for session management
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// AFTER (The fixed code using async/await)
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

// --- AUTHENTICATION ROUTES ---
app.get('/auth/google', passport.authenticate('google', { scope: ['profile'] }));

app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/' }),
    (req, res) => {
        res.redirect('/'); // Successful auth, redirect home.
    }
);

// AFTER (The fixed code)
app.get('/auth/logout', (req, res, next) => {
    req.logout(function(err) {
        if (err) { return next(err); }
        res.redirect('/');
    });
});
// --- API ROUTES ---
// Middleware to check if user is authenticated
const ensureAuth = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).send('Not authorized');
};

// Get current logged-in user
app.get('/api/current_user', (req, res) => {
    res.send(req.user);
});

// Get all notes for the logged-in user
app.get('/api/notes', ensureAuth, async (req, res) => {
    const notes = await Note.find({ owner: req.user.id });
    res.json(notes);
});

// Add a new note
app.post('/api/notes', ensureAuth, async (req, res) => {
    const newNote = new Note({
        text: req.body.text,
        owner: req.user.id,
    });
    await newNote.save();
    res.status(201).json(newNote);
});


app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));