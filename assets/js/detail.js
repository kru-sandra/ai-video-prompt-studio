(() => {
  const id = new URLSearchParams(location.search).get('id') || '001';
  document.getElementById('prompt-title').innerHTML = 'Prompt <em>' + String(id).padStart(3,'0') + '</em>';
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      const target = document.getElementById(button.dataset.copy);
      if (!target || !target.textContent.trim()) return;
      try { await navigator.clipboard.writeText(target.textContent); const old=button.textContent; button.textContent='คัดลอกแล้ว ✓'; setTimeout(()=>button.textContent=old,1600); }
      catch { button.textContent='ไม่สามารถคัดลอกได้'; }
    });
  });
})();