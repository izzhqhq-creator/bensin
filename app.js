const KEY='pemantauBensin';
const blank=()=>({isi:[],servis:[],harga:{Pertalite:10000,Pertamax:0},interval:2000,bulan:2,odo:[],cadang:''});
let D=blank();try{D=Object.assign(blank(),JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
let tab=0,edit=null;
const lama=k=>edit&&edit.k===k?D[k].find(x=>x.id===edit.id):null;
function ubah(k,id){edit={k,id};tab={isi:1,servis:2,odo:0}[k];render();scrollTo(0,0)}
function taruh(k,data){const o=lama(k);if(o)Object.assign(o,data);else D[k].push({id:Date.now(),...data});edit=null;save()}
const aksi=(k,id)=>`<span style="display:flex;gap:6px;align-items:start"><button class="alt" onclick="ubah('${k}',${id})">Edit</button><button class="del" onclick="hapus('${k}',${id})">Hapus</button></span>`;
const batal=o=>o?'<button class="alt" onclick="go(tab)">Batal edit</button>':'';
// ingatkan bila 30 hari belum mencadangkan (dihitung dari catatan pertama bila belum pernah)
function ingat(){const a=[...D.isi,...D.servis,...D.odo];if(!a.length)return '';const n=selisih(D.cadang||iso(new Date(Math.min(...a.map(x=>x.id)))),today());
 return n<30?'':card(`<h2>Waktunya cadangkan data</h2><p>${D.cadang?'Cadangan terakhir '+tgl(D.cadang):'Data belum pernah dicadangkan'}.</p><button onclick="backup()">Cadangkan sekarang</button>`,'k')}
const $=i=>document.getElementById(i);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){alert('Data gagal disimpan. Penyimpanan HP mungkin penuh.')}};
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const today=()=>iso(new Date());
const tgl=s=>new Date(s+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
const num=(n,d=0)=>n.toLocaleString('id-ID',{maximumFractionDigits:d});
const sorted=()=>[...D.isi].sort((a,b)=>a.km-b.km);
const last=a=>a[a.length-1];
// km/L: dari isi penuh ke isi penuh berikutnya
function konsumsi(){const out=[];let start=null,l=0;for(const x of sorted()){if(start!==null)l+=x.total/x.harga;if(x.penuh){if(start!==null&&l>0&&x.km>start)out.push({tgl:x.tgl,v:(x.km-start)/l});start=x.km;l=0}}return out}
function bulanan(){const m={};for(const x of D.isi){const k=x.tgl.slice(0,7);m[k]=(m[k]||0)+x.total}return Object.entries(m).sort()}
const points=()=>[...D.isi,...D.servis,...D.odo].sort((a,b)=>a.tgl.localeCompare(b.tgl)||a.km-b.km);
const kmNow=()=>Math.max(0,...points().map(x=>x.km));
// tambah n bulan; 31 Des + 2 bulan = akhir Februari
function tambahBulan(s,n){const[y,m,d]=s.split('-').map(Number);return iso(new Date(y,m-1+n,Math.min(d,new Date(y,m+n,0).getDate())))}
const selisih=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
function status(){const s=[...D.servis].sort((a,b)=>a.km-b.km).pop();if(!s)return null;
 const next=s.km+D.interval,sisa=next-kmNow(),p=points();let avg=0,estKm=null;
 if(p.length>1){const days=selisih(p[0].tgl,last(p).tgl),d=Math.max(...p.map(x=>x.km))-p[0].km;if(days>=1)avg=d/days}
 // perkiraan dihitung dari tanggal catatan terakhir, bukan dari hari ini
 if(avg>0){const t=new Date(last(p).tgl+'T00:00');t.setDate(t.getDate()+Math.max(0,Math.floor(sisa/avg)));estKm=iso(t)}
 const batas=tambahBulan(s.tgl,D.bulan),hari=selisih(today(),batas),pakaiKm=estKm!==null&&estKm<batas,jadwal=pakaiKm?estKm:batas;
 const lewat=sisa<=0||hari<=0,dekat=sisa<=600||selisih(today(),jadwal)<=14;
 return{s,next,sisa,avg,estKm,batas,hari,jadwal,sebab:pakaiKm?D.interval+' km':D.bulan+' bulan',cls:lewat?'m':dekat?'k':'h',txt:lewat?'Lewat jadwal, segera service':dekat?'Segera oli + service':'Aman'}}
const row=(a,b)=>`<div class="r"><span>${a}</span><b>${b}</b></div>`;
const card=(x,c='')=>`<section class="${c}">${x}</section>`;
const field=(id,l,type,val='',extra='')=>`<label>${l}<input id="${id}" type="${type}" value="${val}" ${extra}></label>`;
function ringkas(st){if(!st)return card('<h2>Jadwal service belum diisi</h2><p>Buka tab Service, lalu catat service terakhirmu.</p>','b');
 const total=selisih(st.s.tgl,st.batas),pct=Math.min(100,Math.max(0,(D.interval-st.sisa)/D.interval*100,(total-st.hari)/total*100));
 return card(`<h2>${st.txt}</h2><progress max="100" value="${pct}" style="width:100%"></progress>${row('Service terakhir',tgl(st.s.tgl)+', '+num(st.s.km)+' km')}${row('Batas km',num(st.next)+' km (sisa '+num(st.sisa)+')')}${row('Batas waktu',tgl(st.batas)+' ('+(st.hari>0?st.hari+' hari lagi':'sudah tiba')+')')}${row('Km diperkirakan tercapai',st.estKm?tgl(st.estKm):'Data belum cukup')}${row('Jadwal service',tgl(st.jadwal)+', karena '+st.sebab)}${st.avg?row('Rata-rata harian',num(st.avg)+' km'):''}`,st.cls)}
function chart(data,fmt){if(!data.length)return '<p>Belum ada data.</p>';const max=Math.max(...data.map(d=>d[1]));return '<div class="bars">'+data.map(([l,v])=>`<div><b>${fmt(v)}</b><i style="height:${v/max*100}px"></i>${l}</div>`).join('')+'</div>'}
const bln=k=>new Date(k+'-01T00:00').toLocaleDateString('id-ID',{month:'short'});
const views=[
()=>{const o=lama('odo'),c=last(konsumsi()),m=bulanan().find(b=>b[0]===today().slice(0,7));
 return `<h1>Supra X 125 FI</h1>`+ingat()+card(`<p>Kilometer terakhir</p><div class="big">${num(kmNow())} km</div>`)+ringkas(status())+card(row('Konsumsi terakhir',c?num(c.v,1)+' km/L':'Butuh 2x isi penuh')+row('Bensin bulan ini',rp(m?m[1]:0)))+'<button onclick="go(1)">+ Catat isi bensin</button>'+
 card(`<h2>${o?'Edit km':'Update km cepat'}</h2>`+field('ot','Tanggal','date',o?o.tgl:today())+field('okm','Kilometer (odometer)','number',o?o.km:'','inputmode="numeric"')+'<button class="alt" onclick="simpanOdo()">Simpan km</button>'+batal(o))+
 (D.odo.length?card('<h2>Riwayat km</h2>'+[...D.odo].sort((a,b)=>b.km-a.km).map(x=>row(`${tgl(x.tgl)}, ${num(x.km)} km`,aksi('odo',x.id))).join('')):'')},
()=>{const o=lama('isi'),sel=v=>v?'selected':'';return `<h1>${o?'Edit isi bensin':'Isi bensin'}</h1>`+card(field('t','Tanggal','date',o?o.tgl:today())+field('km','Kilometer (odometer)','number',o?o.km:'','inputmode="numeric"')+
 `<label>Jenis bensin<select id="j" onchange="pick()"><option>Pertalite</option><option ${sel(o&&o.jenis==='Pertamax')}>Pertamax</option></select></label>`+
 field('hg','Harga per liter (Rp), ubah bila naik/turun','number',o?o.harga:D.harga.Pertalite||'','oninput="hit()"')+field('tot','Total bayar (Rp)','number',o?o.total:'','inputmode="numeric" oninput="hit()"')+
 `<label>Isi sampai penuh?<select id="pn"><option value="">Tidak penuh</option><option value="1" ${sel(o&&o.penuh)}>Penuh</option></select></label>`)+card(row('Liter','<span id="lt">'+num(o?o.total/o.harga:0,2)+' L</span>'),'b')+'<button onclick="simpanIsi()">Simpan</button>'+batal(o)+
 card('<h2>Riwayat</h2>'+(sorted().reverse().map(x=>row(`${tgl(x.tgl)}, ${num(x.km)} km<br>${x.jenis}, ${rp(x.total)}${x.penuh?', penuh':''}`,aksi('isi',x.id))).join('')||'<p>Belum ada catatan.</p>'))},
()=>{const o=lama('servis'),st=status();return `<h1>Oli dan service</h1>`+ringkas(st)+(st?'<button class="alt" onclick="kalender()">Tambah ke Kalender HP</button>':'')+
 card('<h2>'+(o?'Edit':'Catat')+' ganti oli + service</h2>'+field('st','Tanggal','date',o?o.tgl:today())+field('skm','Kilometer','number',o?o.km:'','inputmode="numeric"')+'<button onclick="simpanServis()">Simpan service</button>'+batal(o))+
 card('<h2>Riwayat</h2>'+([...D.servis].sort((a,b)=>b.km-a.km).map(x=>row(`${tgl(x.tgl)}, ${num(x.km)} km`,aksi('servis',x.id))).join('')||'<p>Belum ada catatan.</p>'))+
 card(field('iv','Jarak antar service (km)','number',D.interval)+field('bl','Jarak waktu antar service (bulan)','number',D.bulan)+'<button class="alt" onclick="ubahInterval()">Simpan jadwal</button>')},
()=>{const k=konsumsi().slice(-6),n=k.length;let tren='Butuh minimal 3x isi penuh untuk membaca tren.';
 if(n>1){const d=k[n-1].v-k[n-2].v;tren=`Terakhir ${d>=0?'lebih irit':'lebih boros'} ${num(Math.abs(d),1)} km/L dari sebelumnya.`}
 return '<h1>Analisis</h1>'+card('<h2>Konsumsi (km/L)</h2>'+chart(k.map(x=>[tgl(x.tgl).replace(/ \d{4}$/,''),x.v]),v=>num(v,1))+`<p>${tren}</p>`)+card('<h2>Pengeluaran per bulan</h2>'+chart(bulanan().slice(-6).map(([a,b])=>[bln(a),b]),v=>num(v/1000)+'rb'))+
 card('<h2>Cadangan data</h2><p>Data hanya ada di HP ini. Cadangkan secara berkala.</p><button onclick="csv()">Ekspor ke Excel (CSV)</button><button class="alt" onclick="backup()">Cadangkan (JSON)</button><label>Pulihkan dari cadangan<input type="file" accept=".json" onchange="pulih(this)" style="padding-top:12px"></label>')}];
function render(){$('v').innerHTML=views[tab]();$('n').innerHTML=['Beranda','Isi Bensin','Service','Analisis'].map((t,i)=>`<button ${i===tab?'aria-current="page"':''} onclick="go(${i})">${t}</button>`).join('')}
function go(i){edit=null;tab=i;render();scrollTo(0,0)}
function pick(){$('hg').value=D.harga[$('j').value]||'';hit()}
function hit(){const h=+$('hg').value;$('lt').textContent=num(h?+$('tot').value/h:0,2)+' L'}
// kilometer harus naik seiring tanggal
function cek(t,km,id){if(!t||!(km>0))return 'Isi tanggal dan kilometer.';if(t>today())return 'Tanggal tidak boleh di masa depan.';
 if(points().filter(x=>x.id!==id).some(x=>(x.tgl<t&&x.km>km)||(x.tgl>t&&x.km<km)))return 'Kilometer tidak cocok dengan catatan di tanggal lain. Periksa lagi.';return ''}
function simpanIsi(){const t=$('t').value,km=+$('km').value,h=+$('hg').value,tot=+$('tot').value,j=$('j').value;
 const e=cek(t,km,edit?.id)||((h>0&&tot>0)?'':'Isi harga per liter dan total bayar.');if(e)return alert(e);
 D.harga[j]=h;taruh('isi',{tgl:t,km,jenis:j,harga:h,total:tot,penuh:!!$('pn').value});go(0)}
function simpanServis(){const t=$('st').value,km=+$('skm').value,e=cek(t,km,edit?.id);if(e)return alert(e);taruh('servis',{tgl:t,km});render()}
function simpanOdo(){const t=$('ot').value,km=+$('okm').value,e=cek(t,km,edit?.id);if(e)return alert(e);taruh('odo',{tgl:t,km});render()}
function ubahInterval(){const v=+$('iv').value,b=+$('bl').value;if(!(v>0&&Number.isInteger(b)&&b>0))return alert('Isi km lebih dari 0 dan bulan berupa angka bulat.');D.interval=v;D.bulan=b;save();render()}
function hapus(k,id){if(!confirm('Hapus catatan ini?'))return;D[k]=D[k].filter(x=>x.id!==id);if(edit?.id===id)edit=null;save();render()}
function kalender(){const s=status(),a=s.jadwal.replace(/-/g,''),b=new Date(s.jadwal+'T00:00');b.setDate(b.getDate()+1);
 open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Ganti oli + service motor')+'&dates='+a+'/'+iso(b).replace(/-/g,'')+'&details='+encodeURIComponent('Batas '+s.next+' km atau '+tgl(s.batas)))}
function unduh(nama,isi,tipe){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([isi],{type:tipe}));a.download=nama;a.click()}
function csv(){const r=[['Jenis catatan','Tanggal','Km','Bensin','Harga/L','Total','Liter','Penuh'],...sorted().map(x=>['Isi bensin',x.tgl,x.km,x.jenis,x.harga,x.total,(x.total/x.harga).toFixed(2).replace('.',','),x.penuh?'Ya':'Tidak']),...D.servis.map(x=>['Service',x.tgl,x.km]),...D.odo.map(x=>['Update km',x.tgl,x.km])];unduh('bensin-'+today()+'.csv','\ufeff'+r.map(a=>a.join(';')).join('\n'),'text/csv')}
function backup(){D.cadang=today();save();unduh('cadangan-bensin-'+today()+'.json',JSON.stringify(D),'application/json');render()}
async function pulih(el){try{const x=JSON.parse(await el.files[0].text());const ok=a=>Number.isFinite(a.id)&&Number.isFinite(a.km)&&/^\d{4}-\d\d-\d\d$/.test(a.tgl);
 if(!x.isi.every(a=>ok(a)&&a.harga>0&&Number.isFinite(a.total)&&['Pertalite','Pertamax'].includes(a.jenis))||!x.servis.every(ok)||!(x.odo||[]).every(ok)||!(x.interval>0))throw 0;
 if(!confirm('Ganti semua data dengan isi cadangan?'))return;D={odo:x.odo||[],cadang:today(),isi:x.isi,servis:x.servis,harga:{Pertalite:+x.harga.Pertalite||0,Pertamax:+x.harga.Pertamax||0},interval:+x.interval,bulan:Number.isInteger(x.bulan)&&x.bulan>0?x.bulan:2};save();go(0)}catch(e){alert('File cadangan tidak valid.')}}
if(typeof navigator!=='undefined'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
render();
