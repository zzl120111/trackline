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
    if(row.officialDirection==='up')return 0;if(row.officialDirection==='down')return 1;
    return !Number.isSafeInteger(row.delta) ? 5 : row.delta > 0 ? 0 : row.delta < 0 ? 1 : 2;
  }
  function model(chart, rows) {
    const signed = new Map(), changes = [0,0,0,0,0,0];
    const base = chart.rows.filter(r => goodRank(r.rank));
    const ranked = rows.filter(r => goodRank(r.rank));
    const validMovement = chart.provisionalActual !== true && chart.movement === true && (chart.referenceOnly !== true || chart.rows.some(r=>r.raw_movement && (Number.isSafeInteger(r.delta)||r.movement||r.officialDirection))); 
    let anonymous = 0;
    for (const r of ranked) {
      const raw = String(r.artist ?? '').trim(), who=window.TracklineChartIdentity?.resolve(r), name=who?.name??raw, id=who?.key??raw.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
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
  // The last band ends at the last observed rank for this issue, never the nominal Top N.
  function bands(max) {
    const out=[]; let lo=1;
    for(const end of [10,20,50,100,200,Infinity]) {
      if(lo>max) break;
      const hi=Math.min(end,max);out.push({lo,hi});lo=hi+1;
    }
    return out;
  }
  function rankFigure(artists,max){
    if(!artists.length)return '';
    const bins=bands(max), range=b=>b.lo===b.hi?'#'+b.lo:'#'+b.lo+'–'+b.hi;
    const heading=b=>'<span><span>#'+b.lo+'</span>'+(b.lo===b.hi?'':'<wbr><span>–'+b.hi+'</span>')+'</span>';
    const heat=artists.map(g=>{
      const counts=bins.map(b=>g.ranks.filter(n=>n>=b.lo&&n<=b.hi).length);
      return '<li class="tv-hrow"><b>'+esc(g.name)+'</b><div class="tv-cells">'+counts.map((n,i)=>'<span class="tv-hcell tv-l'+(n===0?0:n===1?1:n<4?2:3)+'"><span class="tv-sr">'+range(bins[i])+'：</span>'+n+'<span class="tv-sr">席</span></span>').join('')+'</div></li>';
    }).join('');
    const details=artists.map(g=>'<li><b>'+esc(g.name)+'</b><span class="tv-exact-ranks">'+g.ranks.map(n=>'<span>#'+n+'</span>').join('')+'</span></li>').join('');
    return '<figure class="tv-heat" style="--tv-n:'+bins.length+'"><figcaption>榜位分布</figcaption><p class="tv-note">每格是该署名落在对应名次区间的席数。</p><div class="tv-key" aria-label="颜色深浅代表席数">'+['0','1','2–3','4+'].map((x,i)=>'<span><i aria-hidden="true" class="tv-l'+i+'"></i>'+x+' 席</span>').join('')+'</div><div class="tv-cells tv-bins" aria-hidden="true">'+bins.map(heading).join('')+'</div><ol>'+heat+'</ol><details class="tv-exact"><summary>查看精确名次（'+artists.length+' 组）</summary><ul>'+details+'</ul></details></figure>';
  }
  function render(chart, rows, date) {
    const v = model(chart, rows), name=esc(chart.name), more=chart.provisionalActual===true ? ' · 暂定实际（参考快照）' : chart.referenceOnly ? ' · 参考榜' : '';
    const begin='<section class="tviz" aria-label="'+name+'榜位图表"><header><h3>'+name+' · 榜位图表</h3><p>刊期 '+esc(date)+' · '+esc(chart.period ?? chart.chartDate ?? '平台统计期未注明')+more+'</p></header>';
    if (!v.ranked) return begin+'<p>'+(!chart.rows.length?'本榜尚无已收录榜位。':'当前筛选没有可绘制的榜位。')+'</p></section>';
    const show=v.artists.slice(0,8);
    const num=v.ranked+' / '+v.full+' 个已收录榜位';
    const bars=show.map(g=>'<li><div class="tv-label"><b>'+esc(g.name)+'</b><span>'+g.ranks.length+' 席 · 最高 #'+g.ranks[0]+'</span></div><div class="tv-track" aria-hidden="true"><i style="width:'+(100*g.ranks.length/show[0].ranks.length).toFixed(2)+'%"></i></div></li>').join('');
    const artistFigure=bars ? '<figure><figcaption>上榜最多的艺人署名</figcaption><ol>'+bars+'</ol><small>显示前 '+show.length+' 组；合作署名不拆分。同席数按最高榜位排序。</small></figure>' : '<p>这些榜位没有艺人署名，无法统计署名分布。</p>';
    const distribution=rankFigure(show,v.max);
    let change='<p class="tv-foot">本榜未提供已核实的同口径升降，不绘制涨跌。</p>';
    if(v.validMovement) {
      const peak=Math.max(1,...v.changes);
      change='<figure><figcaption>榜位变动 · '+(chart.provisionalActual===true?'参考快照口径（暂定非正式）':chart.referenceOnly?'参考来源口径（非正式）':'按原榜口径')+'</figcaption><ul>'+v.changes.map((n,i)=>'<li><div class="tv-label"><span>'+categories[i]+'</span><span>'+n+' 席</span></div><div class="tv-track" aria-hidden="true"><i style="width:'+(100*n/peak).toFixed(2)+'%"></i></div></li>').join('')+'</ul></figure>';
    }
    return begin+'<p>'+num+' · '+v.artists.length+' 组署名'+(v.anonymous?' · '+v.anonymous+' 席未署名':'')+'</p><div class="tv-grid">'+artistFigure+distribution+'</div>'+change+'</section>';
  }
  globalThis.TracklineChartViz = {render,model,bands};
})();
