(() => {
  const grid = document.getElementById('prompt-grid');
  const pagination = document.getElementById('pagination');
  const pageLabel = document.getElementById('page-label');
  const totalPages = 10;
  let currentPage = Math.min(totalPages, Math.max(1, Number(new URLSearchParams(location.search).get('page')) || 1));
  // เพิ่มข้อมูลจริงในอาร์เรย์นี้เมื่อมีภาพและ Prompt พร้อมแล้ว โดยใช้เลข 1–100
  const promptData = {};
  function render() {
    pageLabel.textContent = 'หน้า ' + currentPage;
    grid.innerHTML = '';
    const start = (currentPage - 1) * 10 + 1;
    for (let id = start; id < start + 10; id++) {
      const item = promptData[id];
      const card = document.createElement(item ? 'a' : 'div');
      card.className = 'prompt-card' + (item ? ' available' : '');
      if (item) card.href = 'prompt.html?id=' + id;
      const image = item && item.image ? '<img src="' + item.image + '" alt="' + (item.title || 'Prompt ' + id) + '" style="width:100%;height:100%;object-fit:cover">' : '<span class="thumb-symbol">✦</span>';
      card.innerHTML = '<div class="thumb"><span class="thumb-number">' + String(id).padStart(3,'0') + '</span>' + image + '</div><div class="card-info"><b>' + (item ? (item.title || 'Prompt ' + String(id).padStart(3,'0')) : 'Prompt ' + String(id).padStart(3,'0')) + '</b><small>' + (item ? 'ดูรายละเอียด Prompt' : 'รอเพิ่มเนื้อหา') + '</small><span class="status">' + (item ? 'พร้อมใช้งาน ↗' : 'กำลังเพิ่ม') + '</span></div>';
      grid.appendChild(card);
    }
    pagination.innerHTML = '';
    const prev = document.createElement('button'); prev.className='page-btn'; prev.textContent='‹'; prev.setAttribute('aria-label','หน้าก่อน'); prev.disabled=currentPage===1; prev.onclick=()=>go(currentPage-1); pagination.appendChild(prev);
    for(let p=1;p<=totalPages;p++){const b=document.createElement('button');b.className='page-btn'+(p===currentPage?' active':'');b.textContent=p;b.setAttribute('aria-label','หน้า '+p);if(p===currentPage)b.setAttribute('aria-current','page');b.onclick=()=>go(p);pagination.appendChild(b)}
    const next=document.createElement('button');next.className='page-btn';next.textContent='›';next.setAttribute('aria-label','หน้าถัดไป');next.disabled=currentPage===totalPages;next.onclick=()=>go(currentPage+1);pagination.appendChild(next);
  }
  function go(page){currentPage=page;history.replaceState(null,'','?page='+page);render();window.scrollTo({top:0,behavior:'smooth'});}
  render();
})();