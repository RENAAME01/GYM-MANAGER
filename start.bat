@echo off
title Gym Attendance and Fee Management System
echo ========================================================
echo    GYM ATTENDANCE AND FEE MANAGEMENT SYSTEM
echo ========================================================
echo.
echo Starting Gym Management Server...
start "" http://localhost:5000
node backend/server.js
pause
