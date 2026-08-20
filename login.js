const accounts = {
  admin: "admin123"
};

const loginScreen = document.getElementById('login-screen');
const app = document.getElementById('app');

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');

const signupForm = document.getElementById('signup-form');
const signupError = document.getElementById('signup-error');

// ----- Switching between Log In and Create Account -----
document.getElementById('show-signup').addEventListener('click', function(e){
  e.preventDefault();
  loginForm.style.display = 'none';
  signupForm.style.display = 'block';
  loginError.textContent = '';
});

document.getElementById('show-login').addEventListener('click', function(e){
  e.preventDefault();
  signupForm.style.display = 'none';
  loginForm.style.display = 'block';
  signupError.textContent = '';
});

// ----- Log in -----
loginForm.addEventListener('submit', function(e){
  e.preventDefault();
  const user = document.getElementById('username').value.trim();
  const pass = document.getElementById('password').value;

  if(accounts[user] && accounts[user] === pass){
    loginError.textContent = '';
    loginScreen.style.display = 'none';
    app.style.display = 'block';
  } else {
    loginError.textContent = 'Invalid username or password.';
  }
});

// ----- Create account -----
signupForm.addEventListener('submit', function(e){
  e.preventDefault();
  const user = document.getElementById('signup-username').value.trim();
  const pass = document.getElementById('signup-password').value;
  const confirm = document.getElementById('signup-confirm').value;

  if(!user){
    signupError.textContent = 'Please enter a username.';
    return;
  }
  if(accounts[user]){
    signupError.textContent = 'That username is already taken.';
    return;
  }
  if(pass.length < 6){
    signupError.textContent = 'Password must be at least 6 characters.';
    return;
  }
  if(pass !== confirm){
    signupError.textContent = 'Passwords do not match.';
    return;
  }

  accounts[user] = pass;
  signupError.textContent = '';
  signupForm.reset();

  // Send them back to the login form, pre-filled, ready to sign in
  signupForm.style.display = 'none';
  loginForm.style.display = 'block';
  document.getElementById('username').value = user;
  document.getElementById('password').value = '';
  loginError.textContent = 'Account created — you can log in now.';
});

// ----- Log out -----
document.getElementById('logout-btn').addEventListener('click', function(){
  app.style.display = 'none';
  loginScreen.style.display = 'flex';
  loginForm.style.display = 'block';
  signupForm.style.display = 'none';
  loginForm.reset();
  signupForm.reset();
  loginError.textContent = '';
  signupError.textContent = '';
});