const bcrypt = require('bcryptjs');

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        trim: true
    },
    emailId: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password:{
        type:String,
        select:false
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true // Only exists if they use Google Auth
    },
    role: {
        type: String,
        enum: ['recruiter', 'candidate'],
        default: 'recruiter'
    },
    plan: {
        type: String,
        enum: ['free', 'premium'],
        default: 'free'
    },
    // SaaS Specific Fields
    roomsCreatedCount: {
        type: Number,
        default: 0
    },
    tokenVersion: { type: Number, default: 0 },
    stripeSubscriptionId: String, // For future payments
    premiumExpiryDate: Date,
}, {
    timestamps: true
});

userSchema.pre('save', async function() {
    if (!this.isModified('password')) return;
    try{
    this.password = await bcrypt.hash(this.password, 12);
    }
    catch(err)
    {
    throw new Error("Password hashing failed: " + error.message);
    }
});
// We could add a post-delete hook here if needed later.

const User = mongoose.model("User", userSchema);
module.exports = User;