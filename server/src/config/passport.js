const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

passport.use('google-candidate', new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:5000/api/auth/google/callback",
    passReqToCallback: true 
  },
  async (req, accessToken, refreshToken, profile, done) => {
    try {
        const email = profile.emails[0].value;
        let user = await User.findOne({ emailId: email });
        
        if (!user) {
            user = await User.create({
                firstName: profile.name.givenName,
                lastName: profile.name.familyName,
                emailId: email,
                googleId: profile.id,
                role: 'candidate' // Default role for Google sign-ins via this link
            });
        }
        return done(null, user);
    } catch (err) {
        return done(err, null);
    }
  }
));

// Essential for persisting the user session during the redirect
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
    const user = await User.findById(id);
    done(null, user);
});