// ScreenQuest - script.js
// Only basic JavaScript is used: variables, if-else, for loops, normal functions, arrays, objects, DOM and localStorage.

// ---------- Variables that store the app's data ----------
var goalMinutes = 180;                       // daily goal (default 180 minutes)
var usedMinutes = 0;                         // screen time logged today
var dayNumber = 1;                           // demo day counter
var currentStreak = 0;
var longestStreak = 0;

var weekMinutes = [0, 0, 0, 0, 0, 0, 0];     // minutes used on the last 7 finished days
var weekGoals = [0, 0, 0, 0, 0, 0, 0];       // goal of those same days
var challengesDone = [false, false, false, false, false]; // status of the 5 challenges
var badgeDays = [1, 3, 7, 14];               // streak needed for each badge
var totalChallenges = 5;

var currentUser = null;                      // username of logged-in user


// ---------- 1. Authentication & Storage ----------

// Gets the list of registered users from localStorage
function getUsers() {
  var saved = localStorage.getItem("sq_users");
  if (saved === null) {
    return [];
  }
  return JSON.parse(saved);
}

// Saves the list of registered users to localStorage
function saveUsers(usersList) {
  localStorage.setItem("sq_users", JSON.stringify(usersList));
}

// Shows an error or info message on login/signup pages
function showAuthMessage(text, isSuccess) {
  var box = document.getElementById("authMessage");
  if (box === null) {
    return;
  }
  if (isSuccess) {
    box.className = "message msg-ok";
  } else {
    box.className = "message msg-bad";
  }
  box.innerText = text;
}

// Called when "Sign up" button is clicked on signup.html
function signupUser() {
  var userBox = document.getElementById("signupUsername");
  var passBox = document.getElementById("signupPassword");
  var confirmBox = document.getElementById("signupConfirm");

  var username = userBox.value.trim();
  var password = passBox.value;
  var confirmPassword = confirmBox.value;

  if (username === "" || password === "") {
    showAuthMessage("Please enter a username and password.", false);
    return;
  }
  if (password.length < 4) {
    showAuthMessage("Password must be at least 4 characters long.", false);
    return;
  }
  if (password !== confirmPassword) {
    showAuthMessage("Passwords do not match.", false);
    return;
  }

  var users = getUsers();

  // Check if username already exists using a basic loop
  for (var i = 0; i < users.length; i++) {
    if (users[i].username.toLowerCase() === username.toLowerCase()) {
      showAuthMessage("That username is already taken.", false);
      return;
    }
  }

  // Add new user object
  var newUser = {
    username: username,
    password: password
  };
  users.push(newUser);
  saveUsers(users);

  // Log the user in right away and redirect to Dashboard
  localStorage.setItem("sq_current_user", username);
  window.location.href = "index.html";
}

// Called when "Login" button is clicked on login.html
function loginUser() {
  var userBox = document.getElementById("loginUsername");
  var passBox = document.getElementById("loginPassword");

  var username = userBox.value.trim();
  var password = passBox.value;

  if (username === "" || password === "") {
    showAuthMessage("Please enter both username and password.", false);
    return;
  }

  var users = getUsers();
  var foundUser = null;

  for (var i = 0; i < users.length; i++) {
    if (users[i].username.toLowerCase() === username.toLowerCase() && users[i].password === password) {
      foundUser = users[i];
      break;
    }
  }

  if (foundUser === null) {
    showAuthMessage("Invalid username or password.", false);
    return;
  }

  localStorage.setItem("sq_current_user", foundUser.username);
  window.location.href = "index.html";
}

// Called when "Logout" button is clicked in the navbar
function logoutUser() {
  localStorage.removeItem("sq_current_user");
  window.location.href = "login.html";
}

// Loads the logged-in user's tracker data from localStorage
function loadUserData() {
  if (currentUser === null) {
    return;
  }

  var saved = localStorage.getItem("sq_data_" + currentUser);
  if (saved !== null) {
    var data = JSON.parse(saved);
    goalMinutes = data.goalMinutes;
    usedMinutes = data.usedMinutes;
    dayNumber = data.dayNumber;
    currentStreak = data.currentStreak;
    longestStreak = data.longestStreak;
    weekMinutes = data.weekMinutes;
    weekGoals = data.weekGoals;
    if (data.challengesDone) {
      challengesDone = data.challengesDone;
    }
  }
}

// Saves the logged-in user's tracker data to localStorage
function saveUserData() {
  if (currentUser === null) {
    return;
  }

  var data = {
    goalMinutes: goalMinutes,
    usedMinutes: usedMinutes,
    dayNumber: dayNumber,
    currentStreak: currentStreak,
    longestStreak: longestStreak,
    weekMinutes: weekMinutes,
    weekGoals: weekGoals,
    challengesDone: challengesDone
  };

  localStorage.setItem("sq_data_" + currentUser, JSON.stringify(data));
}


// ---------- Helper: show minutes as "1h 20m" ----------
function formatTime(minutes) {
  var hours = Math.floor(minutes / 60);
  var mins = minutes % 60;
  if (hours === 0) {
    return mins + " min";
  } else {
    return hours + "h " + mins + "m";
  }
}


// ---------- A. Dashboard ----------

// Called when "Set goal" is clicked
function setGoal() {
  var input = document.getElementById("goalInput");
  var newGoal = parseInt(input.value);

  if (isNaN(newGoal) || newGoal < 1) {
    alert("Please enter a goal of at least 1 minute.");
    return;
  }
  if (newGoal > 1440) {
    alert("A day has only 1440 minutes. Please enter a smaller goal.");
    return;
  }

  goalMinutes = newGoal;
  input.value = "";
  saveUserData();
  updateDashboard();
}

// Called when "Add" is clicked
function logUsage() {
  var input = document.getElementById("usageInput");
  var minutes = parseInt(input.value);

  if (isNaN(minutes) || minutes < 1) {
    alert("Please enter the minutes you used (1 or more).");
    return;
  }
  if (usedMinutes + minutes > 1440) {
    alert("Total screen time cannot be more than 1440 minutes in a day.");
    return;
  }

  usedMinutes = usedMinutes + minutes;
  input.value = "";
  saveUserData();
  updateDashboard();
}

// Called when "Reset today" is clicked: clears usage and challenges, keeps goal and streak
function resetToday() {
  usedMinutes = 0;
  uncheckAllChallenges();
  saveUserData();
  updateAll();
}

// Redraws goal, used, remaining, progress bar and message (only if on Dashboard page)
function updateDashboard() {
  var goalEl = document.getElementById("goalText");
  if (goalEl === null) {
    return;
  }

  var remaining = goalMinutes - usedMinutes;
  var percent = Math.round((usedMinutes / goalMinutes) * 100);

  goalEl.innerText = formatTime(goalMinutes);
  document.getElementById("usedText").innerText = formatTime(usedMinutes);

  // Remaining time (or how much we went over)
  if (remaining >= 0) {
    document.getElementById("remainingLabel").innerText = "Remaining";
    document.getElementById("remainingText").innerText = formatTime(remaining);
  } else {
    document.getElementById("remainingLabel").innerText = "Over limit by";
    document.getElementById("remainingText").innerText = formatTime(0 - remaining);
  }

  // Progress bar width can never be more than 100%
  var barWidth = percent;
  if (barWidth > 100) {
    barWidth = 100;
  }
  var bar = document.getElementById("progressBar");
  bar.style.width = barWidth + "%";
  document.getElementById("percentText").innerText = percent + "%";

  // Bar colour and message depend on how much of the goal is used
  var message = document.getElementById("usageMessage");
  if (percent > 100) {
    bar.className = "progress-bar bar-over";
    message.className = "message msg-bad";
    message.innerText = "Goal exceeded by " + formatTime(0 - remaining) + ". Put the phone down and take a break.";
  } else if (percent === 100) {
    bar.className = "progress-bar bar-warn";
    message.className = "message msg-warn";
    message.innerText = "You have used your full goal. No screen time left today.";
  } else if (percent >= 80) {
    bar.className = "progress-bar bar-warn";
    message.className = "message msg-warn";
    message.innerText = "Careful! You are close to your daily goal.";
  } else if (usedMinutes === 0) {
    bar.className = "progress-bar bar-ok";
    message.className = "message msg-ok";
    message.innerText = "No screen time logged yet. Start your day strong!";
  } else if (percent >= 50) {
    bar.className = "progress-bar bar-ok";
    message.className = "message msg-ok";
    message.innerText = "You are past halfway. Keep an eye on the clock.";
  } else {
    bar.className = "progress-bar bar-ok";
    message.className = "message msg-ok";
    message.innerText = "Great job! You are well within your limit.";
  }
}


// ---------- B. Challenges ----------

// Counts how many challenges are completed in our array
function countCompleted() {
  var count = 0;
  for (var i = 0; i < totalChallenges; i++) {
    if (challengesDone[i] === true) {
      count = count + 1;
    }
  }
  return count;
}

// Clears all challenges in the array and checkboxes if present
function uncheckAllChallenges() {
  for (var i = 0; i < totalChallenges; i++) {
    challengesDone[i] = false;
    var box = document.getElementById("challenge" + (i + 1));
    if (box !== null) {
      box.checked = false;
    }
  }
}

// Syncs the checkboxes on challenges.html from the saved array when the page opens
function loadChallengesToDOM() {
  var firstBox = document.getElementById("challenge1");
  if (firstBox === null) {
    return;
  }
  for (var i = 0; i < totalChallenges; i++) {
    var box = document.getElementById("challenge" + (i + 1));
    box.checked = challengesDone[i];
  }
}

// Called whenever a checkbox is changed on challenges.html
function updateChallenges() {
  var firstBox = document.getElementById("challenge1");
  if (firstBox === null) {
    return;
  }

  // Read checkboxes, update array, and strike through the text of ticked challenges
  for (var i = 1; i <= totalChallenges; i++) {
    var box = document.getElementById("challenge" + i);
    var label = document.getElementById("challengeLabel" + i);
    challengesDone[i - 1] = box.checked;

    if (box.checked) {
      label.className = "form-check-label done";
    } else {
      label.className = "form-check-label";
    }
  }

  saveUserData();

  var done = countCompleted();
  document.getElementById("doneCount").innerText = done;

  var message = document.getElementById("challengeMessage");
  if (done === totalChallenges) {
    message.className = "message msg-ok";
    message.innerText = "Amazing! You completed all 5 challenges today.";
  } else if (done === 0) {
    message.className = "message msg-warn";
    message.innerText = "No challenges completed yet. Pick one and start!";
  } else {
    message.className = "message msg-ok";
    message.innerText = done + " of 5 completed. " + (totalChallenges - done) + " to go.";
  }
}


// ---------- C. Streak, badges and weekly chart ----------

// Demo: pretends one day has passed
function endDay() {
  if (usedMinutes === 0) {
    alert("Log some screen time on the Dashboard first, then end the day.");
    return;
  }

  var done = countCompleted();
  var success = true;
  var reason = "";

  if (usedMinutes > goalMinutes) {
    success = false;
    reason = reason + "You went over your goal. ";
  }
  if (done < 3) {
    success = false;
    reason = reason + "You completed only " + done + " challenges (3 needed). ";
  }

  // Move the last-7-days arrays one place to the left, then add today at the end
  for (var i = 0; i < 6; i++) {
    weekMinutes[i] = weekMinutes[i + 1];
    weekGoals[i] = weekGoals[i + 1];
  }
  weekMinutes[6] = usedMinutes;
  weekGoals[6] = goalMinutes;

  var result = document.getElementById("dayResult");
  if (result !== null) {
    result.className = "message mt-3";
  }

  if (success) {
    currentStreak = currentStreak + 1;
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }
    if (result !== null) {
      result.className = "message msg-ok mt-3";
      result.innerText = "Day " + dayNumber + " successful! Your streak is now " + currentStreak + ".";
    }
  } else {
    currentStreak = 0;
    if (result !== null) {
      result.className = "message msg-bad mt-3";
      result.innerText = "Day " + dayNumber + " missed. " + reason + "Streak reset to 0.";
    }
  }

  // Start the next day
  dayNumber = dayNumber + 1;
  usedMinutes = 0;
  uncheckAllChallenges();
  saveUserData();
  updateAll();
}

// Shows streak numbers and the day counter
function updateStreak() {
  var dayEl = document.getElementById("dayNumber");
  if (dayEl !== null) {
    dayEl.innerText = dayNumber;
  }

  var curEl = document.getElementById("currentStreak");
  var longEl = document.getElementById("longestStreak");
  if (curEl !== null && longEl !== null) {
    curEl.innerText = currentStreak;
    longEl.innerText = longestStreak;
  }
}

// Badges stay unlocked once the longest streak reaches their number
function updateBadges() {
  var firstBadge = document.getElementById("badge0");
  if (firstBadge === null) {
    return;
  }

  for (var i = 0; i < badgeDays.length; i++) {
    var box = document.getElementById("badge" + i);
    var status = document.getElementById("badgeStatus" + i);
    if (longestStreak >= badgeDays[i]) {
      box.className = "badge-box unlocked";
      status.innerText = "Unlocked";
    } else {
      box.className = "badge-box locked";
      status.innerText = "Locked";
    }
  }
}

// Draws the 7 bars. The last bar is "yesterday" (the most recently ended day).
function updateWeekChart() {
  var firstBar = document.getElementById("bar0");
  if (firstBar === null) {
    return;
  }

  // Find the biggest value so bars are scaled to fit (minimum scale 60)
  var scale = 60;
  for (var i = 0; i < 7; i++) {
    if (weekMinutes[i] > scale) {
      scale = weekMinutes[i];
    }
    if (weekGoals[i] > scale) {
      scale = weekGoals[i];
    }
  }

  for (var j = 0; j < 7; j++) {
    var dayLabel = dayNumber - 7 + j;
    var bar = document.getElementById("bar" + j);
    var value = document.getElementById("barValue" + j);
    var label = document.getElementById("barLabel" + j);

    if (dayLabel < 1) {
      // This day has not happened yet
      bar.style.height = "0%";
      bar.className = "week-bar";
      value.innerText = "";
      label.innerText = "-";
    } else {
      bar.style.height = Math.round((weekMinutes[j] / scale) * 100) + "%";
      if (weekMinutes[j] <= weekGoals[j]) {
        bar.className = "week-bar fill-ok";
      } else {
        bar.className = "week-bar fill-over";
      }
      value.innerText = weekMinutes[j];
      label.innerText = "Day " + dayLabel;
    }
  }
}


// ---------- Update everything on the current page ----------
function updateAll() {
  updateDashboard();
  loadChallengesToDOM();
  updateChallenges();
  updateStreak();
  updateBadges();
  updateWeekChart();
}


// ---------- Page Startup Check ----------
function initApp() {
  currentUser = localStorage.getItem("sq_current_user");

  // Detect if we are on the login or signup page
  var isLoginPage = document.getElementById("loginUsername") !== null;
  var isSignupPage = document.getElementById("signupUsername") !== null;

  if (isLoginPage || isSignupPage) {
    // If already logged in, go straight to Dashboard
    if (currentUser !== null) {
      window.location.href = "index.html";
    }
    return;
  }

  // Protected pages (index.html, challenges.html, badges.html)
  if (currentUser === null) {
    window.location.href = "login.html";
    return;
  }

  // Show logged-in username in navbar
  var navUser = document.getElementById("navUsername");
  if (navUser !== null) {
    navUser.innerText = "Hi, " + currentUser;
  }

  loadUserData();
  updateAll();
}

// Run when the page opens
initApp();
