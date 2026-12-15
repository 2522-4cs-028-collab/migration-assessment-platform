// Slides between the log-in and sign-up forms without reloading.
// Without JavaScript the same links simply open /login or /signup.
document.addEventListener('DOMContentLoaded', () => {
  const box = document.getElementById('authBox');
  if (!box) return;
  document.querySelectorAll('[data-auth-mode]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const signup = link.dataset.authMode === 'signup';
      box.classList.toggle('sign-up-mode', signup);
      history.replaceState(null, '', signup ? '/signup' : '/login');
      document.title = (signup ? 'Sign up' : 'Log in') + ' · Migration Assessment Platform';
      const first = box.querySelector(signup ? '.sign-up-form input[name=fullName]' : '.sign-in-form input[name=email]');
      if (first) setTimeout(() => first.focus(), 900);
    });
  });
});
