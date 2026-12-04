const S=[[2006,'Le stockage en ligne','Amazon ouvre son service S3.'],[2007,'Le smartphone tactile','Le premier iPhone est présenté.'],[2012,'Le boson de Higgs','Il est découvert au CERN.'],[2015,'La fusée réutilisable','Un étage de Falcon 9 revient se poser.'],[2019,'Image d’un trou noir','La première image est dévoilée.'],[2020,'Vaccins à ARN messager','Ils arrivent contre le Covid en moins d’un an.'],[2021,'Télescope James Webb','Il part observer l’univers lointain.'],[2022,'L’IA qui dialogue','ChatGPT est ouvert au public.'],[2026,'Autour de la Lune','L’équipage d’Artemis II survole la Lune.'],[2027,'Traducteur universel','Chacun parle avec le monde entier.'],[2030,'Villes solaires et éoliennes','Des villes vivent du soleil et du vent.'],[2033,'Cœur réparé','Des tissus imprimés soignent le cœur.'],[2037,'Premiers pas sur Mars','Des humains y marchent.'],[2041,'Eau potable pour tous','Elle arrive dans chaque village.'],[2046,'Le musée des réussites','Toutes les réussites, ouvertes à tous.']];
const ICONES={"2006": "<path d=\"M14 34h22a8 8 0 0 0 0-16 12 12 0 0 0-23-3 10 10 0 0 0 1 19z\"/>", "2007": "<rect x=\"14\" y=\"5\" width=\"20\" height=\"38\" rx=\"4\"/><path d=\"M21 37h6\"/>", "2012": "<circle cx=\"24\" cy=\"24\" r=\"4\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"7\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"7\" transform=\"rotate(60 24 24)\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"7\" transform=\"rotate(120 24 24)\"/>", "2015": "<path d=\"M19 8h10v24H19zM19 28l-8 14M29 28l8 14M8 43h32\"/>", "2019": "<circle cx=\"24\" cy=\"24\" r=\"9\"/><ellipse cx=\"24\" cy=\"24\" rx=\"21\" ry=\"8\" transform=\"rotate(-20 24 24)\"/>", "2020": "<path d=\"M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11zM24 15v16M16 23h16\"/>", "2021": "<path d=\"M18 8h12l6 10-6 10H18l-6-10zM24 28v8M10 41l14-6 14 6\"/>", "2022": "<path d=\"M7 9h34v24H22L12 42v-9H7zM16 21h.1M24 21h.1M32 21h.1\"/>", "2026": "<path d=\"M31 7a18 18 0 1 0 10 30A15 15 0 0 1 31 7z\"/>", "2027": "<circle cx=\"24\" cy=\"24\" r=\"18\"/><path d=\"M6 24h36M24 6c-12 10-12 26 0 36 12-10 12-26 0-36\"/>", "2030": "<circle cx=\"14\" cy=\"13\" r=\"6\"/><path d=\"M33 17v26M33 17V5M33 17l10 7M33 17l-10 7M5 43h20\"/>", "2033": "<path d=\"M24 41S6 30 6 17a10 10 0 0 1 18-6 10 10 0 0 1 18 6c0 13-18 24-18 24zM12 23h7l3-6 5 12 3-6h6\"/>", "2037": "<circle cx=\"24\" cy=\"17\" r=\"11\"/><path d=\"M19 15q5-5 10 0M14 43v-6c0-12 20-12 20 0v6\"/>", "2041": "<path d=\"M24 5s14 16 14 25a14 14 0 0 1-28 0C10 21 24 5 24 5z\"/>", "2046": "<path d=\"M5 17L24 6l19 11zM10 21v17M19 21v17M29 21v17M38 21v17M5 42h38\"/>"};
const $=id=>document.getElementById(id);
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const garder=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let vus=new Set(lire('tampons',[])),courant=-1;
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const cartes=S.map(([an,titre,texte])=>{const li=document.createElement('li'),futur=an>2026;li.className=futur?'futur':'';li.tabIndex=-1;
 li.innerHTML=`<svg class="icone" viewBox="0 0 48 48" aria-hidden="true">${ICONES[an]}</svg><span class="badge">${futur?'IMAGINÉ':'RÉEL'}</span><span class="an">${an}</span><h2>${titre}</h2><p>${texte}</p><button></button>`;
 li.querySelector('button').onclick=()=>{vus.has(an)?vus.delete(an):vus.add(an);garder('tampons',[...vus]);maj();if(vus.has(an))fete(li.querySelector('button'))};
 $('salles').append(li);return {an,li,futur,mots:norm(`${an} ${titre} ${texte}`)}});
function maj(){for(const c of cartes){const b=c.li.querySelector('button'),on=vus.has(c.an);b.textContent=on?'✓ Tamponnée':'Tamponner';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',`${b.textContent} : ${c.an}`)}$('compte').textContent=`${vus.size}/${S.length}`;$('barre').value=vus.size;$('progres-texte').textContent=`${vus.size} sur ${S.length}`}

function filtrer(){const q=norm($('q').value.trim()),t=$('type').value;let n=0;for(const c of cartes){const ok=c.mots.includes(q)&&(!t||(t=='futur')==c.futur);c.li.hidden=!ok;n+=ok}$('vide').hidden=n>0;$('statut').textContent=`${n} salle${n>1?'s':''}`;courant=-1}
function aller(pas){const v=cartes.filter(c=>!c.li.hidden);if(!v.length)return;courant=courant<0?0:(courant+pas+v.length)%v.length;v[courant].li.focus();v[courant].li.scrollIntoView({block:'center'})}
function raz(){$('visite').textContent='Visite guidée';$('q').value='';$('type').value='';filtrer()}
$('q').oninput=$('type').onchange=filtrer;$('retour').onclick=()=>{raz();$('q').focus()};
$('visite').onclick=()=>{aller(1);$('visite').textContent='Salle suivante'};
$('b-aide').onclick=()=>$('d-aide').showModal();$('b-note').onclick=()=>$('d-note').showModal();
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||/INPUT|SELECT/.test(e.target.tagName))return;
 if(e.key=='ArrowRight'){e.preventDefault();aller(1)}if(e.key=='ArrowLeft'){e.preventDefault();aller(-1)}if(e.key=='/'){e.preventDefault();$('q').focus()}if(e.key=='?')$('d-aide').showModal()});
/* Passeport temporel : le détournement */
const fond=new Image();fond.src='assets/brandak/passeport.svg';fond.onload=dessiner;
function dessiner(){const x=$('carte').getContext('2d');x.clearRect(0,0,1000,620);if(fond.complete&&fond.naturalWidth)x.drawImage(fond,0,0,1000,620);
 x.textAlign='left';x.fillStyle='#ffd166';x.font='700 34px Poppins,system-ui';x.fillText(`Voyageur : ${$('nom').value||'Anonyme'}`,60,190);
 S.forEach(([an],i)=>{const cx=110+(i%5)*195,cy=275+Math.floor(i/5)*105,on=vus.has(an),col=an>2026?'#c4a8ff':'#7cf29c';x.beginPath();x.arc(cx,cy,44,0,7);x.lineWidth=4;x.setLineDash(on?[]:[6,8]);x.strokeStyle=on?col:'#55548a';x.stroke();if(on){x.fillStyle=col;x.fill()}x.setLineDash([]);x.fillStyle=on?'#17163a':'#9d9cc4';x.font='700 25px Poppins,system-ui';x.textAlign='center';x.fillText(an,cx,cy+9)});
 x.fillStyle='#fbfbff';x.font='24px Poppins,system-ui';x.fillText(vus.size==S.length?'Voyage complet : bravo !':`${vus.size} époque${vus.size>1?'s':''} débloquée${vus.size>1?'s':''} sur ${S.length}`,500,560)}
$('b-passeport').onclick=()=>{dessiner();$('d-passeport').showModal()};$('nom').value=lire('nom','');$('nom').oninput=()=>{garder('nom',$('nom').value);dessiner()};
$('telecharger').onclick=()=>{const a=document.createElement('a');a.href=$('carte').toDataURL('image/png');a.download='passeport-temporel.png';a.click()};
maj();filtrer();if(!lire('accueil',false)){$('d-accueil').showModal();garder('accueil',true)}

/* Curseur temporel : dernière salle atteinte à l'année choisie */
function escale(){return S.filter(s=>s[0]<=+$('curseur').value).pop()}
function voyager(){const a=+$('curseur').value,[an,titre]=escale();$('fusee').style.left=`${(a-2006)/40*100}%`;$('machine').classList.toggle('futur',a>2026);
 $('escale').textContent=`${a} · ${a>2026?'IMAGINÉ':'RÉEL'} · ${a==an?titre:`dernière escale : ${an}, ${titre}`}`;$('curseur').setAttribute('aria-valuetext',$('escale').textContent)}
$('curseur').oninput=voyager;
$('voir').onclick=()=>{raz();const c=cartes.find(c=>c.an==escale()[0]);courant=cartes.indexOf(c);c.li.focus();c.li.scrollIntoView({block:'center'})};
voyager();
/* Audioguide : voix du navigateur, bouton absent si non disponible */
if('speechSynthesis' in window){let actif=null;
 const stop=()=>{if(actif){actif.textContent='🔊 Écouter';actif=null}};
 S.forEach(([an,titre,texte],i)=>{const b=document.createElement('button');b.textContent='🔊 Écouter';b.setAttribute('aria-label',`Écouter ou arrêter : ${an}`);
  b.onclick=()=>{const meme=actif==b;speechSynthesis.cancel();stop();if(meme)return;
   const u=new SpeechSynthesisUtterance(`${an}. ${an>2026?'Futur imaginé. ':''}${titre}. ${texte}`);u.lang='fr-FR';u.onend=u.onerror=()=>{if(actif==b)stop()};actif=b;b.textContent='■ Arrêter';speechSynthesis.speak(u)};
  cartes[i].li.append(b)});
 addEventListener('pagehide',()=>speechSynthesis.cancel())}
/* Ma réussite de 2046 */
function carteReussite(){const x=$('r-carte').getContext('2d'),an=$('r-an').value;$('r-an-texte').textContent=an;
 x.fillStyle='#17163a';x.fillRect(0,0,1000,620);x.strokeStyle='#c4a8ff';x.lineWidth=8;x.strokeRect(24,24,952,572);x.textAlign='center';
 x.fillStyle='#c4a8ff';x.font='700 30px Poppins,system-ui';x.fillText('MUSÉE DU TEMPS · SALLE IMAGINÉE',500,95);
 x.fillStyle='#ffd166';x.font='800 130px Poppins,system-ui';x.fillText(an,500,240);
 x.fillStyle='#fbfbff';x.font='700 46px Poppins,system-ui';const rows=[''];for(const m of ($('r-titre').value.trim()||'Mon invention').split(/\s+/)){const t=(rows.at(-1)+' '+m).trim();rows.at(-1)&&x.measureText(t).width>860?rows.push(m):rows[rows.length-1]=t}
 rows.forEach((r,i)=>x.fillText(r,500,340+i*60,880));
 x.fillStyle='#cfd0f0';x.font='28px Poppins,system-ui';x.fillText(`Imaginée par ${$('r-nom').value.trim()||'un visiteur'}`,500,540)}
$('b-reussite').onclick=()=>{carteReussite();$('d-reussite').showModal()};
for(const id of ['r-titre','r-nom','r-an'])$(id).oninput=carteReussite;
$('r-telecharger').onclick=()=>{const a=document.createElement('a');a.href=$('r-carte').toDataURL('image/png');a.download='ma-reussite-2046.png';a.click()};
/* Partage du lien */
$('partager').onclick=async()=>{const url=location.href.split('#')[0];
 try{if(navigator.share)await navigator.share({title:document.title,url});else{await navigator.clipboard.writeText(url);$('partage-etat').textContent='Lien copié.'}}
 catch(e){if(e.name!='AbortError')$('partage-etat').textContent=`Copiez ce lien : ${url}`}};
/* Confettis (coupés si l'utilisateur réduit les animations) */
function fete(el){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=el.getBoundingClientRect();
 for(let i=0;i<18;i++){const c=document.createElement('i');c.className='confetti';c.setAttribute('aria-hidden','true');c.style.left=`${r.left+r.width/2}px`;c.style.top=`${r.top}px`;c.style.background=['#ffd166','#7cf29c','#c4a8ff','#ff6b9d'][i%4];document.body.append(c);
  c.animate([{transform:'none',opacity:1},{transform:`translate(${(Math.random()-.5)*220}px,${-40-Math.random()*120}px) rotate(${Math.random()*540}deg)`,opacity:0}],{duration:900,easing:'ease-out'}).onfinish=()=>c.remove()}}
/* Jeu : 5 questions tirées des salles, sans afficher l'année */
let jeu=[],rang=0,score=0;
function question(){$('j-num').textContent=`Question ${rang+1} sur ${jeu.length}`;$('j-question').textContent=jeu[rang][1];$('j-retour').textContent='';$('j-suite').hidden=true;$('j-reel').disabled=$('j-futur').disabled=false}
function lancer(){const m=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);const reel=m(S.filter(s=>s[0]<=2026)),futur=m(S.filter(s=>s[0]>2026));jeu=m([...reel.slice(0,3),...futur.slice(0,2)]);rang=score=0;$('j-suite').textContent='Continuer';question()}
function repondre(futur){const [an,titre,texte]=jeu[rang],bon=(an>2026)==futur;score+=bon;$('j-reel').disabled=$('j-futur').disabled=true;
 $('j-retour').textContent=`${bon?'Bravo !':'Raté.'} ${an>2026?'Imaginé':'Réel'} (${an}). ${texte}`;$('j-suite').hidden=false;if(rang==jeu.length-1)$('j-suite').textContent='Voir mon score';$('j-suite').focus()}
$('b-jeu').onclick=()=>{lancer();$('d-jeu').showModal()};$('j-reel').onclick=()=>repondre(false);$('j-futur').onclick=()=>repondre(true);
$('j-suite').onclick=()=>{if(rang>=jeu.length){lancer();return}rang++;if(rang<jeu.length){question();$('j-reel').focus();return}
 $('j-num').textContent='Terminé';$('j-question').textContent=`Votre score : ${score} sur ${jeu.length}`;$('j-retour').textContent='';$('j-suite').textContent='Rejouer';if(score==jeu.length)fete($('j-question'))};
