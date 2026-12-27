const EN=document.documentElement.lang==='en',LOC=EN?'en-US':'ko-KR',X=EN?{combo:n=>n+' in a row!',boom:'VITAMIN BURST!',boss:'Cough Cloud King!',ranks:['Captain of the Tangerine Squad','Trusted squad member','Zesty new recruit','Not quite ripe yet'],win:'You held them off for 60 seconds!',lose:'The cold got past the tangerine',next:s=>s>=9000?'The top rank unlocks at 16,000. One more try?':s>=4000?'Trusted rank unlocks at 9,000':'Zesty rank unlocks at 4,000',share:s=>`I scored ${s} in Tangerine Squad. Your turn, 60 seconds!`,copied:'Link copied',title:'Tangerine Squad',on:'Turn sound on',off:'Turn sound off'}:{combo:n=>n+' 연속!',boom:'비타민 폭발!',boss:'대왕 기침구름!',ranks:['동네를 지킨 귤 대장','든든한 귤 특공대원','새콤한 신입 대원','아직 덜 익은 귤'],win:'60초를 다 막아냈어요!',lose:'감기가 귤을 지나갔어요',next:s=>s>=4000?'4,000점 달성! 이 자리에 매장 쿠폰이나 응모 버튼이 들어가요 (예시)':(4000-s).toLocaleString('ko-KR')+'점만 더 모으면 쿠폰이 열려요 (예시)',share:s=>`귤 특공대에서 ${s}점! 너도 60초만 해봐`,copied:'주소를 복사했어요',title:'귤 특공대',on:'소리 켜기',off:'소리 끄기'};
const $=q=>document.querySelector(q),stage=$('#stage'),W=540;
const ratio=Math.min(2.16,Math.max(1.6,innerWidth<700?innerHeight/innerWidth:1.78)),H=Math.round(W*ratio);
stage.style.setProperty('--ar',W/H);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,TIME=60,NEED=5,POWER=6500;
const KIND={slime:{hp:1,size:74,score:100,r:.36},fever:{hp:2,size:80,score:180,r:.36},cough:{hp:5,size:122,score:400,r:.38},boss:{hp:46,size:250,score:2500,r:.38,tex:'cough'}};
const best=()=>{try{return +localStorage.getItem('gyul-best')||0}catch{return 0}},saveBest=v=>{try{localStorage.setItem('gyul-best',v)}catch{}};
const heart=on=>`<svg class="${on?'':'off'}" viewBox="0 0 24 24"><path d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.8A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>`;

class Game extends Phaser.Scene{
 preload(){for(const k of['bg','hero','slime','fever','cough','slice'])this.load.image(k,`img/${k}.webp`)}
 create(){
  const g=this.make.graphics({add:false}),tex=(k,s,f)=>{g.clear();f(g);g.generateTexture(k,s,s)};
  tex('dot',16,g=>g.fillStyle(0xffffff).fillCircle(8,8,8));
  tex('puff',44,g=>{g.fillStyle(0xb9a6e6).fillCircle(22,22,20);g.fillStyle(0xe6dcff).fillCircle(17,16,8)});
  tex('pip',26,g=>{g.fillStyle(0xffffff).fillEllipse(13,13,16,25);g.fillStyle(0xff8b1f).fillEllipse(13,13,11,20)});
  const c=this.textures.createCanvas('glow',256,256),x=c.getContext(),r=x.createRadialGradient(128,128,10,128,128,128);r.addColorStop(0,'rgba(255,220,110,.95)');r.addColorStop(1,'rgba(255,170,40,0)');x.fillStyle=r;x.fillRect(0,0,256,256);c.refresh();
  const b=this.add.image(W/2,H,'bg').setOrigin(.5,1);b.setScale(Math.max(W/b.width,H/b.height));
  this.add.particles(0,0,'dot',{x:{min:0,max:W},y:-10,lifespan:9000,speedY:{min:60,max:130},speedX:{min:-18,max:18},scale:{min:.12,max:.42},alpha:{min:.35,max:.8},frequency:140,advance:9000});
  this.shots=this.physics.add.group({maxSize:90});this.foes=this.physics.add.group();this.spit=this.physics.add.group({maxSize:40});this.items=this.physics.add.group();
  this.glow=this.add.image(0,0,'glow').setBlendMode('ADD').setVisible(false);
  this.hero=this.physics.add.image(W/2,H*.8,'hero');this.fit(this.hero,104,.3);
  this.burst=this.add.particles(0,0,'dot',{speed:{min:80,max:330},scale:{start:.95,end:0},lifespan:{min:260,max:520},emitting:false,tint:[0xffc83d,0xff8b1f,0xffffff]}).setDepth(5);
  this.poof=this.add.particles(0,0,'puff',{speed:{min:30,max:140},scale:{start:.8,end:0},alpha:{start:.8,end:0},lifespan:480,emitting:false}).setDepth(4);
  this.labels=Array.from({length:14},()=>this.add.text(0,0,'',{fontFamily:'Jua, sans-serif',fontSize:'26px',color:'#fff3da',stroke:'#7a2c00',strokeThickness:6}).setOrigin(.5).setDepth(6).setVisible(false));
  this.physics.add.overlap(this.shots,this.foes,(s,f)=>this.hit(s,f));
  this.physics.add.overlap(this.hero,this.foes,(h,f)=>this.touch(f));
  this.physics.add.overlap(this.hero,this.spit,(h,s)=>{s.disableBody(true,true);this.hurt()});
  this.physics.add.overlap(this.hero,this.items,(h,i)=>this.take(i));
  this.input.on('pointerdown',p=>this.grip={x:p.x,y:p.y});this.input.on('pointerup',()=>this.grip=null);
  this.input.on('pointermove',p=>{if(!this.grip||!p.isDown||!this.live)return;this.goal.x+=(p.x-this.grip.x)*1.15;this.goal.y+=(p.y-this.grip.y)*1.15;this.grip={x:p.x,y:p.y}});
  this.keys=this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S');
  this.goal={x:W/2,y:H*.8};this.live=false;window.game=this;stage.dataset.ready=1}
 fit(o,size,r){o.setDisplaySize(size,size);const w=o.width;o.body.setCircle(w*r,w*(.5-r),w*(.5-r));o.base=o.scaleX;return o}
 begin(){
  for(const g of[this.shots,this.foes,this.spit,this.items])g.getChildren().slice().forEach(o=>g===this.shots||g===this.spit?o.disableBody(true,true):o.destroy());
  Object.assign(this,{live:true,score:0,kills:0,combo:0,maxc:0,comboT:0,lives:3,gauge:0,power:0,safe:0,left:TIME*1000,fireT:0,spawnT:500,wave:0,boss:null,bossDone:false});
  this.goal={x:W/2,y:H*.8};this.hero.setPosition(W/2,H+80).setAlpha(1);stage.dataset.state='play';stage.classList.remove('power');this.hud();Sound.play()}
 hud(){$('#score').textContent=this.score.toLocaleString(LOC);$('#gauge i').style.transform=`scaleX(${this.power>0?this.power/POWER:this.gauge/NEED})`;$('#lives').innerHTML=[0,1,2].map(i=>heart(i<this.lives)).join('');$('#combo').textContent=this.combo>2?X.combo(this.combo):''}
 say(t){const b=$('#banner');b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
 label(x,y,t){const l=this.labels.find(l=>!l.visible);if(!l)return;l.setText(t).setPosition(Phaser.Math.Clamp(x,60,W-60),y).setAlpha(1).setVisible(true);this.tweens.add({targets:l,y:y-54,alpha:0,duration:650,onComplete:()=>l.setVisible(false)})}
 fire(){
  const x=this.hero.x,y=this.hero.y-46,add=(dx,a,k)=>{const s=this.shots.get(x+dx,y,k);if(!s)return;s.enableBody(true,x+dx,y,true,true).setTexture(k);this.fit(s,k==='slice'?58:26,.42);s.pierce=k==='slice';s.seen=new Set;s.setVelocity(Math.sin(a)*820,-Math.cos(a)*820).setRotation(a).setAngularVelocity(s.pierce?520:0)};
  if(this.power>0)[-.36,-.18,0,.18,.36].forEach(a=>add(0,a,'slice'));else{add(-13,0,'pip');add(13,0,'pip')}Sound.shot()}
 spawn(k,x=Phaser.Math.Between(50,W-50)){
  const d=KIND[k],f=this.foes.create(x,-d.size/2,d.tex||k);this.fit(f,d.size,d.r);Object.assign(f,{k,hp:d.hp,x0:x,t:Math.random()*6,spitT:900+Math.random()*900});
  const s=1+(TIME*1000-this.left)/TIME/1000*.55;f.setVelocityY(k==='slime'?150*s:k==='fever'?120*s:k==='boss'?90:74*s);return f}
 hit(s,f){if(!f.active||s.seen.has(f))return;s.seen.add(f);if(!s.pierce)s.disableBody(true,true);f.hp-=s.pierce?2:1;
  if(f.hp<=0)return this.kill(f);Sound.hit();f.setTintFill(0xffffff);this.time.delayedCall(50,()=>f.active&&f.clearTint())}
 kill(f){const d=KIND[f.k];this.combo++;this.comboT=1500;this.maxc=Math.max(this.maxc,this.combo);this.kills++;const pt=d.score*(1+Math.min(1,Math.floor(this.combo/5)*.2));this.score+=Math.round(pt/10)*10;
  this.label(f.x,f.y,'+'+Math.round(pt/10)*10);this.burst.explode(f.k==='boss'?60:14,f.x,f.y);this.poof.explode(6,f.x,f.y);Sound.kill(Math.min(this.combo,12));
  if(f.k==='boss'){this.boss=null;if(!calm)this.cameras.main.shake(260,.012);for(let i=-1;i<2;i++)this.drop(f.x+i*60,f.y)}else if(Math.random()<(f.k==='cough'?.9:.3))this.drop(f.x,f.y);f.destroy();this.hud()}
 drop(x,y){const i=this.items.create(x,y,'slice');this.fit(i,62,.5);i.setVelocity(Phaser.Math.Between(-40,40),150).setAngularVelocity(70)}
 take(i){i.destroy();this.score+=50;Sound.item();this.burst.explode(8,this.hero.x,this.hero.y-20);if(this.power<=0&&++this.gauge>=NEED){this.gauge=0;this.power=POWER;stage.classList.add('power');this.glow.setVisible(true);this.say(X.boom);Sound.power()}this.hud()}
 touch(f){if(this.power>0){f.k==='boss'?0:this.kill(f);return}if(f.k!=='boss'&&this.safe<=0){this.poof.explode(6,f.x,f.y);f.destroy()}this.hurt()}
 hurt(){if(this.safe>0||this.power>0||!this.live)return;this.lives--;this.combo=0;this.safe=1600;Sound.hurt();if(!calm)this.cameras.main.shake(180,.01);stage.classList.add('hurt');setTimeout(()=>stage.classList.remove('hurt'),120);this.hud();if(this.lives<=0)this.over(false)}
 over(done){if(!this.live)return;this.live=false;this.power=0;this.glow.setVisible(false);stage.classList.remove('power');Sound.stop();Sound.end();this.foes.getChildren().slice().forEach(f=>{this.poof.explode(4,f.x,f.y);f.destroy()});this.spit.getChildren().forEach(s=>s.disableBody(true,true));
  const nb=this.score>best();if(nb)saveBest(this.score);const r=X.ranks[[16000,9000,4000,0].findIndex(v=>this.score>=v)];
  $('#why').textContent=done?X.win:X.lose;$('#final').textContent=this.score.toLocaleString(LOC);$('#rank').textContent=r;$('#kills').textContent=this.kills;$('#maxc').textContent=this.maxc;$('#best').textContent=Math.max(best(),this.score).toLocaleString(LOC);
  $('#coupon').textContent=X.next(this.score);
  this.time.delayedCall(done?700:500,()=>{stage.dataset.state='over';$('#again').focus({preventScroll:true})})}
 update(t,ms){
  const real=Math.min(ms,400);ms=Math.min(ms,50);const h=this.hero,k=this.keys,sp=ms*.62;
  if(this.live){if(k.LEFT.isDown||k.A.isDown)this.goal.x-=sp;if(k.RIGHT.isDown||k.D.isDown)this.goal.x+=sp;if(k.UP.isDown||k.W.isDown)this.goal.y-=sp;if(k.DOWN.isDown||k.S.isDown)this.goal.y+=sp}
  this.goal.x=Phaser.Math.Clamp(this.goal.x,44,W-44);this.goal.y=Phaser.Math.Clamp(this.goal.y,H*.3,H-70);
  const e=1-Math.exp(-ms/55),dx=(this.goal.x-h.x)*e;h.x+=dx;h.y+=(this.goal.y-h.y)*e+Math.sin(t/260)*.35;h.setRotation(Phaser.Math.Clamp(dx*.03,-.3,.3));
  h.setVisible(stage.dataset.state==='play');this.glow.setPosition(h.x,h.y).setScale(1.25+Math.sin(t/90)*.12);
  if(!this.live)return;
  this.left-=real;this.safe-=ms;h.setAlpha(this.safe>0?.45+.4*Math.sin(t/45):1);const s=Math.max(0,Math.ceil(this.left/1000)),T=$('#time');if(T.textContent!=s){T.textContent=s;T.classList.toggle('low',s<=10)}
  if(this.left<=0)return this.over(true);
  if(this.combo&&(this.comboT-=ms)<=0){this.combo=0;this.hud()}
  if(this.power>0){this.power-=ms;$('#gauge i').style.transform=`scaleX(${Math.max(0,this.power/POWER)})`;if(this.power<=0){stage.classList.remove('power');this.glow.setVisible(false);this.safe=700}}
  if((this.fireT-=ms)<=0){this.fire();this.fireT=this.power>0?150:190}
  const age=TIME-this.left/1000;
  if(!this.bossDone&&age>38){this.bossDone=true;this.boss=this.spawn('boss',W/2);this.say(X.boss);Sound.boss()}
  if((this.spawnT-=ms)<=0){this.spawnT=Phaser.Math.Linear(880,400,Math.min(1,age/50))*(this.boss?1.7:1);const n=this.wave++;
   if(n%9===8){const x=Phaser.Math.Between(90,W-90);[-1,0,1].forEach(i=>this.spawn('slime',Phaser.Math.Clamp(x+i*78,46,W-46)))}else this.spawn(age>14&&n%7===5?'cough':age>5&&Math.random()<.42?'fever':'slime')}
  for(const f of this.foes.getChildren().slice()){f.t+=ms/1000;const w=1+Math.sin(f.t*6)*.045;f.setScale(f.base*w,f.base*(2-w));
   if(f.k==='slime')f.x=Phaser.Math.Clamp(f.x0+Math.sin(f.t*2.4)*46,38,W-38);else if(f.k==='fever'){if(f.y>90)f.setVelocityX(Phaser.Math.Clamp((h.x-f.x)*1.1,-110,110));f.rotation=Math.sin(f.t*3)*.16}
   else{if(f.k==='boss'){if(f.y>H*.3){f.setVelocityY(0);f.x=W/2+Math.sin(f.t*.9)*(W/2-120)}}if((f.spitT-=ms)<=0&&f.y>20&&f.y<H*.62){f.spitT=f.k==='boss'?760:1900;const a=Math.atan2(h.y-f.y,h.x-f.x);(f.k==='boss'?[-.3,.3]:[0]).forEach(o=>{const s=this.spit.get(f.x,f.y+20,'puff');if(s){s.enableBody(true,f.x,f.y+20,true,true);this.fit(s,30,.4);s.setVelocity(Math.cos(a+o)*230,Math.sin(a+o)*230)}})}}
   if(f.y>H+90)f.destroy()}
  for(const o of this.shots.getChildren())if(o.active&&(o.y<-40||o.x<-40||o.x>W+40))o.disableBody(true,true);
  for(const o of this.spit.getChildren())if(o.active&&(o.y>H+30||o.y<-30||o.x<-30||o.x>W+30))o.disableBody(true,true);
  for(const o of this.items.getChildren().slice()){const d=Phaser.Math.Distance.Between(o.x,o.y,h.x,h.y);if(d<150||this.power>0){o.x+=(h.x-o.x)*.09;o.y+=(h.y-o.y)*.09}if(o.y>H+50)o.destroy()}
 }}
new Phaser.Game({type:Phaser.AUTO,parent:'canvas',width:W,height:H,backgroundColor:'#0f1a40',physics:{default:'arcade'},scale:{mode:Phaser.Scale.FIT},audio:{noAudio:true},banner:false,scene:Game});
const start=()=>{Sound.on();window.game?.begin()};
$('#play').onclick=start;$('#again').onclick=start;
$('#share').onclick=async()=>{const d={title:X.title,text:X.share($('#final').textContent),url:location.href};try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.text+' '+d.url);$('#share').textContent=X.copied}}catch{}};
$('#mute').onclick=e=>{const b=e.currentTarget,v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);b.setAttribute('aria-label',v?X.on:X.off);Sound.mute(v)};
document.addEventListener('visibilitychange',()=>{const g=window.game;if(!g)return;document.hidden?g.scene.pause():g.scene.resume();Sound.pause(document.hidden)});
