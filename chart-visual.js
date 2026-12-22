/* Same saved rows as the table. No extra requests, inferred history or play counts. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const goodRank = n => Number.isSafeInteger(n) && n > 0;
  const categories = ['上升','下降','持平','新进','回榜','未标明'];
  function movement(row) {
    const state = String(row.movement ?? '').trim().toLowerCase();
    if (['new_entry','new','new entry'].includes(state)) return 3;
    if (['reentry','re-entry','re_entry'].includes(state)) return 4;
    return !Number.isSafeInteger(row.delta) ? 5 : row.delta > 0 ? 0 : row.delta < 0 ? 1 : 2;
  }
  function model(chart, rows) {
    const signed = new Map(), changes = [0,0,0,0,0,0];
    const base = chart.rows.filter(r => goodRank(r.rank));
    const ranked = rows.filter(r => goodRank(r.rank));
    const validMovement = chart.movement === true && chart.referenceOnly !== true;
    let anonymous = 0;
    for (const r of ranked) {
      const name = String(r.artist ?? '').trim(), id = name.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
      if (name) {
        let g = signed.get(id);
        if (!g) signed.set(id,g = {name, ranks:[]});
        g.ranks.push(r.rank);
      } else anonymous++;
      if (validMovement) changes[movement(r)]++;
    }
    const artists = [...signed.values()];
    artists.forEach(g => g.ranks.sort((a,b)=>a-b));
    artists.sort((a,b)=>b.ranks.length-a.ranks.length || a.ranks[0]-b.ranks[0] || a.name.localeCompare(b.name));
    return {artists, anonymous, changes, validMovement, ranked:ranked.length, full:base.length,
      max:base.reduce((n,r)=>Math.max(n,r.rank),0)};
  }
  function render(chart, rows, date) {
    const v = model(chart, rows), name=esc(chart.name), more=chart.referenceOnly ? ' · 参考榜' : '';
    const begin='<section class="tviz" aria-label="'+name+'榜位图表"><header><h3>'+name+' · 榜位图表</h3><p>刊期 '+esc(date)+' · '+esc(chart.period ?? chart.chartDate ?? '平台统计期未注明')+more+'</p></header>';
    if (!v.ranked) return begin+'<p>'+(!chart.rows.length?'本榜尚无已收录榜位。':'当前筛选没有可绘制的榜位。')+'</p></section>';
    const show=v.artists.slice(0,8);
    const num=v.ranked+' / '+v.full+' 个已收录榜位';
    const bars=show.map(g=>'<li><div class="tv-label"><b>'+esc(g.name)+'</b><span>'+g.ranks.length+' 席 · 最高 #'+g.ranks[0]+'</span></div><div class="tv-track" aria-hidden="true"><i style="width:'+(100*g.ranks.length/show[0].ranks.length).toFixed(2)+'%"></i></div></li>').join('');
    const artistFigure=bars ? '<figure><figcaption>上榜最多的艺人署名</figcaption><ol>'+bars+'</ol><small>显示前 '+show.length+' 组；合作署名不拆分。同席数按最高榜位排序。</small></figure>' : '<p>这些榜位没有艺人署名，无法统计署名分布。</p>';
    // Each dot is an actual observed ordinal rank, not a score estimating popularity.
    const rankFigure=show.length?'<figure><figcaption>这些署名的实际榜位</figcaption><div class="tv-axis"><span>#1</span><span>较后榜位 →</span><span>#'+v.max+'</span></div><ul>'+show.map(g=>'<li><div class="tv-label"><b>'+esc(g.name)+'</b><span>'+g.ranks.map(n=>'#'+n).join('、')+'</span></div><div class="tv-ruler" aria-hidden="true">'+g.ranks.map(n=>'<i style="left:'+((n-1)/Math.max(1,v.max-1)*100).toFixed(3)+'%"></i>').join('')+'</div></li>').join('')+'</ul></figure>':'';
    let change='<p class="tv-foot">本榜未提供已核实的同口径升降，不绘制涨跌。</p>';
    if(v.validMovement) {
      const peak=Math.max(1,...v.changes);
      change='<figure><figcaption>榜位变动 · 按原榜口径</figcaption><ul>'+v.changes.map((n,i)=>'<li><div class="tv-label"><span>'+categories[i]+'</span><span>'+n+' 席</span></div><div class="tv-track" aria-hidden="true"><i style="width:'+(100*n/peak).toFixed(2)+'%"></i></div></li>').join('')+'</ul></figure>';
    }
    return begin+'<p>'+num+' · '+v.artists.length+' 组署名'+(v.anonymous?' · '+v.anonymous+' 席未署名':'')+'</p><div class="tv-grid">'+artistFigure+rankFigure+'</div>'+change+'</section>';
  }
  globalThis.TracklineChartViz = {render,model};
})();
