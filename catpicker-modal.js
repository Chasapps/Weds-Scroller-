// CatPicker Modal — drop-in module
(function(){
  const tpl = `
  <div class="catpicker-backdrop" id="catpickerBackdrop" role="dialog" aria-modal="true" aria-labelledby="catpickerTitle">
    <div class="catpicker-dialog">
      <div class="catpicker-header">
        <h2 class="catpicker-title" id="catpickerTitle">Pick a category</h2>
      </div>
      <div class="catpicker-body">
        <input id="catpickerSearch" class="catpicker-search" type="text" placeholder="Search categories…" />
        <div id="catpickerList" class="catpicker-list" role="listbox" aria-label="Categories"></div>
      </div>
      <div class="catpicker-actions">
        <button class="catpicker-btn" id="catpickerCancel">Cancel</button>
        <button class="catpicker-btn primary" id="catpickerUse">Use category</button>
      </div>
    </div>
  </div>`;

  function ensureModal(){
    if(document.getElementById('catpickerBackdrop')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = tpl;
    document.body.appendChild(wrap.firstElementChild);
  }

  function buildList(el, cats, freqMap, picked){
    el.innerHTML = '';
    const mk = (name)=>{
      const div = document.createElement('div');
      div.className = 'catpicker-item';
      div.setAttribute('role','option');
      div.dataset.name = name;
      if(name === picked) div.setAttribute('aria-selected','true');
      const span = document.createElement('span');
      span.textContent = name;
      const badge = document.createElement('span');
      badge.className = 'catpicker-badge';
      const f = freqMap[name] || 0;
      badge.textContent = f ? `${f}` : '';
      div.appendChild(span);
      div.appendChild(badge);
      div.addEventListener('click', ()=>{
        document.querySelectorAll('.catpicker-item[aria-selected="true"]').forEach(x=>x.removeAttribute('aria-selected'));
        div.setAttribute('aria-selected','true');
      });
      return div;
    };
    cats.forEach(c=> el.appendChild(mk(c)));
  }

  function openCategoryPicker({categories, current, onChoose}){
    ensureModal();
    const backdrop = document.getElementById('catpickerBackdrop');
    const search = document.getElementById('catpickerSearch');
    const list = document.getElementById('catpickerList');
    const btnUse = document.getElementById('catpickerUse');
    const btnCancel = document.getElementById('catpickerCancel');

    const uniq = Array.from(new Set(categories.map(c=> (c||'').trim()).filter(Boolean)));
    if(!uniq.includes('Uncategorised')) uniq.unshift('Uncategorised');

    // frequency map: count occurrences in currently loaded txns if available
    let freq = {};
    try{
      if(Array.isArray(window.CURRENT_TXNS)){
        for(const t of window.CURRENT_TXNS){
          const k = (t.category||'').trim();
          if(!k) continue;
          freq[k] = (freq[k]||0)+1;
        }
      }
    }catch(e){}

    // sort: most-used first (desc), then A-Z
    const sorted = uniq.slice().sort((a,b)=>{
      const fa = freq[a]||0, fb = freq[b]||0;
      if(fa!==fb) return fb-fa;
      return a.localeCompare(b);
    });

    // initial render
    buildList(list, sorted, freq, current);

    const filter = ()=>{
      const q = search.value.toLowerCase().trim();
      const filtered = sorted.filter(c=> c.toLowerCase().includes(q));
      buildList(list, filtered, freq, (document.querySelector('.catpicker-item[aria-selected="true"]')?.dataset.name)||current);
    };
    search.oninput = filter;

    const close = ()=>{
      backdrop.classList.remove('show');
      // small cleanup
      search.value='';
    };
    btnCancel.onclick = close;
    backdrop.onclick = (e)=>{ if(e.target===backdrop) close(); };

    btnUse.onclick = ()=>{
      const selected = (document.querySelector('.catpicker-item[aria-selected="true"]')?.dataset.name) || current || 'Uncategorised';
      onChoose && onChoose(selected);
      close();
    };

    backdrop.classList.add('show');
    setTimeout(()=> search.focus(), 50);
  }

  // expose to global
  window.SL_CatPicker = { openCategoryPicker };
})();