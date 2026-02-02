const planMiddleware = (req, res, next) => {
    const user = req.result; // Populated by your auth middleware

    if (user.plan === 'free' && user.roomsCreatedCount >= 1) {
        return res.status(403).json({
            message: "Free limit reached. Please upgrade to Premium to create more interviews."
        });
    }
    
    // Attach the allowed duration to the request for the controller to use
    req.allowedDuration = user.plan === 'premium' ? 90 : 60;
    next();
};

module.exports = planMiddleware;