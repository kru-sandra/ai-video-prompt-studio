(() => {
  const rawId = new URLSearchParams(location.search).get('id') || '1';
  const numericId = Number(rawId);
  const id = Number.isInteger(numericId) && numericId >= 1 && numericId <= 100 ? numericId : 1;
  const label = String(id).padStart(3, '0');
  const title = document.getElementById('prompt-title');
  title.textContent = 'Prompt ';
  const emphasis = document.createElement('em');
  emphasis.textContent = label;
  title.appendChild(emphasis);

  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      const target = document.getElementById(button.dataset.copy);
      if (!target || !target.textContent.trim()) return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        const old = button.textContent;
        button.textContent = 'คัดลอกแล้ว ✓';
        setTimeout(() => button.textContent = old, 1600);
      } catch {
        button.textContent = 'ไม่สามารถคัดลอกได้';
      }
    });
  });
})();
