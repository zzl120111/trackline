'use strict';
(()=>{const root=document.getElementById('catalog-stats');if(!root)return;
const n=v=>Number.isInteger(v)?v.toLocaleString('zh-CN'):'待核';
const signed=v=>Number.isInteger(v)?(v>0?'+':'')+n(v):'待核';
const time=v=>{if(typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))return v;const d=new Date(v);return v&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit',hour:'numeric',minute:'numeric',hourCycle:'h23'}).format(d):'待确认'};
const el=(tag,text,cls)=>{let x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x};
const metric=(label,value,small)=>{let x=el('div',null,'catalog-metric');x.append(el('span',label),el('strong',value),el('small',small));return x};
const section=(title,text)=>{let x=el('div',null,'catalog-stat-box');x.append(el('h3',title),el('p',text));return x};
fetch('catalog-stats.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('unavailable');return r.json()}).then(s=>{
 if(s.schema!=='trackline-catalog-stats.v1')throw Error('schema');
 const c=s.current.counts,d=s.recent.net||{},pct=(x,y)=>{if(!Number.isInteger(x)||!Number.isInteger(y)||y<=0||x<0||x>y)return '待核';if(x===y)return '100.00%';const rounded=(100*x/y).toFixed(2);return rounded==='100.00'?'<100%':rounded+'%'};
 root.replaceChildren();
 const desc=el('p','最近资料核验时点：'+time(s.current.at)+'（新加坡时间）','muted');root.append(desc);
 const g=el('div',null,'catalog-metrics');
 const h=s.completeness?.global;
 if(h){
   for(const [label,k,den] of [['严格高清图库 ≥1张','photoHDAtLeastOne','profiles'],['严格高清图库 ≥5张','photoHDAtLeastFive','profiles'],['严格高清发行封面','editionHDCover','editions'],['严格高清曲位封面','trackHDCover','positions'],['确证官方原生矢量团标','rootGroupEmblemOfficialNativeVector','rootGroupProfiles']]){
    g.append(metric(label,n(h[k])+' / '+n(h[den]),pct(h[k],h[den])+' · 目标100%，未核清晰度不计'));
   }
 }
 for(const [label,k,detail] of [['艺人／团体及分队','artists','独立档案'],['成员档案','members','独立成员页面'],['发行／作品视图','releases','音频 '+n(c.audioReleaseViews??c.releases)+' · 纯视频 '+n(c.videoOnlyViews??0)],['曲目位置','tracks','音频 '+n(c.audioTrackPositions??c.tracks)+' · 视频 '+n(c.videoOnlyPositions??0)],['有本地图文件的档案（含待核）','localPhotos',pct(c.localPhotos,c.artists+c.members)+' 资料页覆盖'+(Number.isInteger(c.localPhotoFiles)?' · '+n(c.localPhotoFiles)+' 张照片':'')],['发行封面来源（含未证高清）','releaseCovers',pct(c.releaseCovers,c.releases)+' 全部发行视图（含视频）'],['曲目封面来源（含未证高清）','trackCovers',pct(c.trackCovers,c.tracks)+' 全部曲位（含视频）'],['成员生日','memberBirthdates',pct(c.memberBirthdates,c.members)+' 已核覆盖'],['成员国籍','memberNationalities',pct(c.memberNationalities,c.members)+' 有来源字段'],['团内定位','memberPositions',pct(c.memberPositions,c.members)+' 有来源字段'],['曲风或平台分类有据曲位','verifiedGenreTracks',pct(c.verifiedGenreTracks,c.tracks)+' 曲位覆盖'],['具体曲风有据','specificGenreTracks','逐曲风格证据，不含宽泛平台分类'],['仅有平台分类','platformCategoryTracks','具体音乐风格仍需补核'],['榜单歌曲曲风','verifiedGenreSongs',n(c.songEntities)+' 个歌曲实体']])g.append(metric(label,n(c[k]),detail));
 root.append(g,el('p','全部艺人生涯真实发行总量未知；不以收录数量作为完整率分母。原曲序标记也不等于独立来源复核。','muted'));
 const quality=section('资料缺口与核验','明确存有来源期望曲数、且与当前曲序数量一致的版本：'+n(c.explicitExpectedCountMatch)+' / '+n(c.releases)+'（'+pct(c.explicitExpectedCountMatch,c.releases)+'）；这是已有发行的来源曲数一致覆盖率，不是所有生涯资料准确率；其余不能据此认定已核完整。');
 const gaps=el('div',null,'catalog-metrics');
 for(const [label,v,small] of [['艺人曲库缺文件',c.artistCatalogMissing,'按实际页面目录定位'],['艺人曲库为空',c.artistCatalogEmpty,'有目录文件但未收录发行'],['有部分发行的艺人档案',c.artistCatalogPartial,'有发行，至少一个版本仍非全版'],['部分发行',c.partialReleases,'曲位缺失或非全版'],['成员独立音频待核',c.memberAudioCatalogUnresolved??c.memberCatalogUnresolved,'未证独立音频或仅有视频（视频专列，不算发行完整）'],['仅有视频的成员目录',c.memberVideoOnlyCatalog??0,'官方具名公开表演视频，不计商业音频发行'],['成员生日缺项',c.members-c.memberBirthdates,'待核日期'],['成员国籍缺项',c.members-c.memberNationalities,'待核或未公开'],['团内定位缺项',c.members-c.memberPositions,'待核或未公开'],['档案无本地照片',c.artists+c.members-c.localPhotos,'当前收录档案'],['发行封面缺项',c.releases-c.releaseCovers,'当前版本'],['曲位封面缺项',c.tracks-c.trackCovers,'当前曲位'],['具体曲风待核曲位',c.tracks-(c.specificGenreTracks??c.verifiedGenreTracks),'含仅有宽泛平台分类的曲位'],['榜单歌曲曲风待核',c.songEntities-c.verifiedGenreSongs,'当前独立歌曲实体']])gaps.append(metric(label,n(v),small));
 quality.append(gaps);root.append(quality);
 const ptotal=c.photoProfilesTotal;
 const pg=section('照片文件覆盖（全库，非高清达标率）','仅计入已存本站、来源许可明确、成功解码且文件SHA/尺寸一致的不同照片；不把外部候选或重复照片计入。档案数为全部艺人、团体、分队及成员页。');
 const pgstats=el('div',null,'catalog-metrics');
 for(const [label,k] of [['0 张','photoProfilesZero'],['1 张','photoProfilesOne'],['2–4 张','photoProfilesTwoToFour'],['5–15 张','photoProfilesFiveToFifteen'],['超过 15 张','photoProfilesOverFifteen']])pgstats.append(metric(label,n(c[k]),pct(c[k],ptotal)+' · 档案数 / '+n(ptotal)));
 pgstats.append(metric('至少2张档案',n(c.photoProfilesAtLeastTwo),pct(c.photoProfilesAtLeastTwo,ptotal)+' · 全库目标100%'),metric('至少5张档案',n(c.photoProfilesAtLeastFive),pct(c.photoProfilesAtLeastFive,ptotal)+' · 阶段目标>90%，最终100%'),metric('已核原图文件（含关联图）',n(c.verifiedUniquePhotoFiles),'按文件SHA去重；非个人有效图库数量另列'));
 pg.append(pgstats,el('p','每轮至少5张照片的阶段门槛>85%，最终完整目标100%；此处为全库覆盖，不是本轮实查成绩。仍未达到目标的档案继续补核。（有条件继续扩至15张以上）','muted'));root.append(pg);

 const coverage=s.completeness;
 if(coverage?.schema==='trackline-completeness.v1'){
  const box=(title,x)=>{const z=section(title,'每个比例均有独立分母，缺项保留。以下为已收录音频资料的来源覆盖，不等于整个生涯或所有准确性已证实。');const gg=el('div',null,'catalog-metrics');
   const row=(label,k,den,detail='')=>{const val=x[k]??0,tot=x[den]??0;gg.append(metric(label,n(val)+' / '+n(tot),pct(val,tot)+' · 缺少 '+n(tot-val)+(detail?' · '+detail:'')))};
   row('有音频记录的档案','profilesWithAudio','profiles');row('有来源简介的档案','profileIntroSource','profiles');row('成员独立经历有据','memberIndependentBioSource','members','个人经历正文与原出处；不以团体简介代替');
   row('有据经纪／运营公司','profileAgency','profiles');row('有据厂牌','profileLabel','profiles');row('有据名称资料','profileOfficialName','profiles');row('有据别名／花名','profileAlias','profiles');
   gg.append(metric('独立艺人／团体有据粉丝名',n(x.rootFandom??0)+' / '+n(x.rootProfiles??0),pct(x.rootFandom??0,x.rootProfiles??0)+' · 不把仅母团继承称呼算独立粉丝名'),metric('分队／个人沿用母团粉丝称呼',n(x.rootFandomInherited??0),'已核继承称呼 · 非独立粉丝名'),metric('独立艺人／团体有据应援棒名称或寓意',n(x.rootLightstick??0)+' / '+n(x.rootProfiles??0),'并非每档均有产品'),metric('独立艺人／团体有据团徽／团标',n(x.rootEmblem??0)+' / '+n(x.rootProfiles??0),'并非每档均有团徽'),metric('已核实体应援棒产品',n(x.rootLightstickProduct??0),'与专有昵称分开'),metric('已存授权应援棒原图档案',n(x.rootLightstickImage??0),'不计普通艺人图'),metric('已存授权团徽原图档案',n(x.rootEmblemImage??0),'不计普通艺人图'));

   row('成员生日来源','birthday','members');row('成员国籍来源','nationality','members');row('成员主档团籍／定位字段','memberPosition','members','含仅阵容身份的有据记录');row('成员具体职责有据（含补充）','memberPositionConcrete','members','仅实际演唱、舞蹈等职责或队内年龄／领导定位，不等同固定主副职称');
   gg.append(metric('严格有效图库的不同原图',n(x.photoUniqueEligibleSHA??0),'仅有效档案照片；文件SHA去重'));row('至少2张核实真图','photoAtLeastTwo','profiles');row('至少5张核实真图','photoAtLeastFive','profiles');row('至少15张核实真图','photoAtLeastFifteen','profiles');row('至少1张真实高清完整原图','photoHDAtLeastOne','profiles','原像素实查通过，短边≥500px；标注原像素裁取肖像另计');gg.append(metric('原像素裁取单人肖像',n(x.photoClearPortraitCropAssociations??0),'清晰、合法，非完整原摄影，不计严格HD覆盖'));row('至少2张真实高清照片','photoHDAtLeastTwo','profiles');row('至少5张真实高清照片','photoHDAtLeastFive','profiles');row('至少15张真实高清照片','photoHDAtLeastFifteen','profiles');row('团体／分队合法矢量团标','rootGroupEmblemVector','rootGroupProfiles','已核标识、原生SVG结构及许可，目标100%');row('确证官方母图的原生矢量','rootGroupEmblemOfficialNativeVector','rootGroupProfiles','不把百科重绘当官方母图');row('团体／分队已核团标出处','rootGroupEmblemKnown','rootGroupProfiles');gg.append(metric('尚未确定是否为团体的根档案',n(x.rootGroupClassificationUnknown??0),'不计已确认团体分母'));
   row('发行来源','editionSource','editions');row('精确发行日','editionDay','editions');row('发行类型证据','editionType','editions');row('发行有据简介','editionIntro','editions','含已有共享题名简介');row('逐版独立简介','editionIntroExact','editions');
   const proof=(x.editionExact??0)+(x.editionMother??0);gg.append(metric('曲序证据一致',n(proof)+' / '+n(x.editions),pct(proof,x.editions)+' · 完整本版 '+n(x.editionExact??0)+' · 同源母版 '+n(x.editionMother??0)));
   row('发行封面覆盖','editionCover','editions','每版至少一张');row('发行真实高清封面','editionHDCover','editions','原图实审且短边≥500px；目标100%');row('发行可展示封面','editionVisibleCover','editions','不含确认低清图');row('曲位真实高清封面','trackHDCover','positions','原图实审且短边≥500px；目标100%');row('曲位可展示封面','trackVisibleCover','positions','不含确认低清图');row('发行大封面覆盖','editionLargeCover','editions','至少500像素，来源标注尺寸');row('曲位封面覆盖','trackCover','positions','含对应发行封面');row('曲位大封面覆盖','trackLargeCover','positions');
   row('歌曲有直接录音ID','directTrackPositions','positions');row('可辨识录音有封面','recordingsWithCover','recordingsByProviderId','同平台直接ID去重');row('可辨识录音全部收录曲位均有封面','recordingsAllPositionsCover','recordingsByProviderId');
   gg.append(metric('同录音多源封面标识',n(x.recordingsMultipleCoverAssetKeys??0),'不增加歌曲数 · 只在可识别录音中统计'),metric('明确标注版本封面的发行',n(x.editionWithExplicitVariants??0),'真实版本对应 · '+n(x.editionVariantPositions??0)+' 个版次封面位置'),metric('来源图标识去重数',n(x.uniqueCoverAssetKeys??0),'不等于歌曲数，也不等于独立视觉设计数'),metric('明确版本图去重标识',n(x.uniqueExplicitVariantAssetKeys??0),'历史替换图与同图分辨率不计为新封面'));
   row('照片实际清晰度有证','photoUniqueClearVerified','photoUniqueEligibleSHA','实查清晰来源展示图与原图 · 文件SHA去重');gg.append(metric('实查清晰来源展示图（全幅原图未核）',n(x.photoUniqueClearRenditionOnly??0),'不计严格原生高清'));gg.append(metric('非原生处理图（不计真图）',n(x.excludedNonOriginalPhotos??0),'来源注明处理／上采样，原始记录保留'),metric('照片清晰度待核',n(x.photoUniqueUnknown??0),'目视证据不足'),metric('照片确认不清晰',n(x.photoUniqueUnclear??0),'不计达标'));row('封面实际清晰度有证','coverRenderClear','coverRenditions','最终目标100% · 当前实际尺寸资源去重');gg.append(metric('封面清晰度待核',n(x.coverRenderUnknown??0),'仅大尺寸不能算已核'),metric('封面确认不清晰',n(x.coverRenderUnclear??0),'不计达标'),metric('已核样本照片清晰率',pct(x.photoUniqueClearVerified??0,(x.photoUniqueClearVerified??0)+(x.photoUniqueUnclear??0)),'样本比例，不代表全库'),metric('已核样本封面清晰率',pct(x.coverRenderClear??0,(x.coverRenderClear??0)+(x.coverRenderUnclear??0)),'样本比例，不代表全库'));
   row('歌曲具体曲风','trackGenreSpecific','positions');row('曲风或平台分类有据','trackGenreAny','positions');row('歌曲定位有据','trackRole','positions');row('歌曲语言有据','trackLanguage','positions');row('歌词合法来源','trackLyricsSource','positions','不代表全文已授权');row('歌曲有据简介','trackIntro','positions','含已有共享题名简介');row('逐曲位独立简介','trackIntroExact','positions');
   z.append(gg);const panel=el('details',null,'catalog-plan');panel.append(el('summary',title+' · 曲序证据 '+pct(proof,x.editions)+' · 高清发行封面 '+pct(x.editionHDCover??0,x.editions)+' · 高清曲位封面 '+pct(x.trackHDCover??0,x.positions)+' · ≥5张高清真图 '+pct(x.photoHDAtLeastFive??0,x.profiles)+' · 官方原生矢量 '+pct(x.rootGroupEmblemOfficialNativeVector??0,x.rootGroupProfiles)),z);return panel};
  root.append(box('全库完整率明细（音频及档案）',coverage.global));
  if(coverage.batch)root.append(box('本批固定范围完整率明细',coverage.batch));
  for(const line of coverage.notes??[])root.append(el('p',line,'muted'));
 }
 const w=el('div',null,'catalog-stat-rows'),recent=section(s.recent.exactWindow?'最近24小时 · 净增':'自可核基线 · 净增',s.recent.exactWindow?'统计截至 '+time(s.recent.asOf)+'；对比边界的实际版本。':'24小时准确基线不全，以下为最近可核基线至今的净增。');const gs=el('div',null,'catalog-metrics catalog-delta');
 for(const [label,k] of [['艺人／团体','artists'],['成员','members'],['发行版本','releases'],['曲目位置','tracks'],['有照片档案','localPhotos']])gs.append(metric(label,signed(d[k]),'净增'));
 recent.append(gs,el('p','基线：'+time(s.recent.baseline)+'；净增不是复核成功率。','muted'));w.append(recent);
 const r=section('本轮更新 · '+s.round.label,s.round.status);for(const b of s.round.batches||[]){r.append(el('p',b.time+'  '+b.status+(Number.isInteger(b.checkedArtists)?' · 核查艺人 '+n(b.checkedArtists)+' / 核查成员 '+n(b.checkedMembers):'')+' · 新增艺人 '+signed(b.artists)+' / 新增成员 '+signed(b.members)+' / 发行 '+signed(b.releases)+' / 曲位 '+signed(b.tracks)+' / 照片 '+signed(b.photos),'catalog-run'));}if(s.round.summary)r.append(el('p',s.round.summary,'muted'));r.append(el('p',s.round.gaps,'muted'));w.append(r);
 const nxt=section('下轮安排 · '+s.next.label,time(s.next.time)+'（计划）');if(s.next.detail)nxt.append(el('p',s.next.detail));w.append(nxt);root.append(w);
 const plan=el('details',null,'catalog-plan');plan.append(el('summary','查看每日更新计划（新加坡时间）'));for(const [label,key] of [['字母线 · 每日2轮','alpha'],['代际线 · 每日4轮','generation'],['上传与榜单巡检','upload']]){plan.append(el('h4',label),el('p',s.plan[key]));}plan.append(el('p',s.plan.note,'muted'));root.append(plan);
 const link=el('a',(s.current.sourceKind==='base'||String(s.current.sourceKind).includes('父版本'))?'查看本批合并前 GitHub 基线':'查看资料所对应的 GitHub 版本','textlink');link.href='https://github.com/zzl120111/trackline/commit/'+s.current.source;link.target='_blank';link.rel='noopener noreferrer';root.append(link);
}).catch(()=>{root.textContent='本轮资料库统计暂未读取成功，请稍后刷新；不以零代替缺失。'});})();
