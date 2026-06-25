/* ── main.js — lightweight UI helpers ────────────────────────────────────── */

// Auto-dismiss flash messages after 4 s
document.addEventListener('DOMContentLoaded', () => {
  const alerts = document.querySelectorAll('[data-auto-dismiss]');
  alerts.forEach(el => {
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = 'opacity 0.4s, transform 0.4s';
      setTimeout(() => el.remove(), 400);
    }, 4000);
  });

  // Confirm before any delete form
  document.querySelectorAll('form[data-confirm]').forEach(form => {
    form.addEventListener('submit', e => {
      if (!confirm(form.dataset.confirm)) e.preventDefault();
    });
  });
});
