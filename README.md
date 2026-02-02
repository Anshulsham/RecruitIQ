├── client
│   ├── public
│   │   └── vite.svg
│   ├── src
│   │   ├── assets
│   │   │   └── react.svg
│   │   ├── components
│   │   │   ├── CreateSessionModal.jsx
│   │   │   ├── PrivateNotes.jsx
│   │   │   ├── SharedEditor.jsx
│   │   │   └── VideoWindow.jsx
│   │   ├── hooks
│   │   │   └── useWebRTC.js
│   │   ├── pages
│   │   │   ├── AuthPage.jsx
│   │   │   ├── CandidateLobby.jsx
│   │   │   ├── InterviewRoom.jsx
│   │   │   ├── JoinInterview.jsx
│   │   │   └── RecruiterDashboard.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── main.jsx
│   │   └── socket.js
│   ├── eslint.config.js
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── postcss.config.js
│   ├── README.md
│   ├── tailwind.config.js
│   └── vite.config.js
├── server
│   ├── public
│   │   └── reports
│   │       ├── Report_6955f512518b0c660747abaa.pdf
│   │       └── Report_6955fd2ee8ac8d520946ef21.pdf
│   ├── src
│   │   ├── config
│   │   │   ├── db.js
│   │   │   ├── passport.js
│   │   │   └── redis.js
│   │   ├── controllers
│   │   │   ├── authController.js
│   │   │   ├── candidateAuthController.js
│   │   │   ├── interviewAuthController.js
│   │   │   ├── notesController.js
│   │   │   ├── recruiterAuthController.js
│   │   │   └── sessionController.js
│   │   ├── middleware
│   │   │   ├── planMiddleware.js
│   │   │   ├── sessionAuthMiddleware.js
│   │   │   └── userMiddleware.js
│   │   ├── models
│   │   │   ├── InterviewSession.js
│   │   │   └── User.js
│   │   ├── public
│   │   │   └── reports
│   │   │       └── Summary_CANDIDATE_001_1767100915710.pdf
│   │   ├── services
│   │   │   └── emailService.js
│   │   ├── sockets
│   │   │   ├── docHandler.js
│   │   │   └── socketMain.js
│   │   ├── utils
│   │   │   ├── aiService.js
│   │   │   ├── emailService.js
│   │   │   ├── pdfGenerator.js
│   │   │   └── scheduler.js
│   │   ├── workers
│   │   │   └── inviteWorker.js
│   │   └── index.js
│   ├── package-lock.json
│   └── package.json
└── README.md
